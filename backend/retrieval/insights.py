"""Views across reports: related reports, comparison, the knowledge graph and the overview."""

from collections import defaultdict
from itertools import combinations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.pipeline.claims import judge
from backend.providers.base import Answer
from backend.storage.database import Chunk, ClaimPair, Edge, Node, Page, Report

MAX_GRAPH_NODES = 60


def _topic_edges(session: Session, report_ids: list[str] | None = None) -> dict[Node, list[Edge]]:
    statement = select(Node, Edge).join(Edge, Edge.node_id == Node.id).where(Node.kind == "topic")
    if report_ids is not None:
        statement = statement.where(Edge.report_id.in_(report_ids))
    grouped: dict[Node, list[Edge]] = defaultdict(list)
    for node, edge in session.execute(statement.order_by(Node.label, Edge.id)):
        grouped[node].append(edge)
    return grouped


def shared_topics(session: Session, report_ids: list[str] | None = None) -> list[dict]:
    """Topics that at least two reports discuss, most widely shared first."""
    shared = [
        {
            "label": node.label,
            "mentions": [
                {"report_id": e.report_id, "count": e.mentions, "page": e.page, "quote": e.quote}
                for e in edges
            ],
        }
        for node, edges in _topic_edges(session, report_ids).items()
        if len(edges) > 1
    ]
    return sorted(
        shared,
        key=lambda topic: (
            -len(topic["mentions"]),
            -sum(m["count"] for m in topic["mentions"]),
            topic["label"],
        ),
    )


def claim_pairs(
    session: Session, report_ids: list[str] | None = None, limit: int = 100
) -> list[dict]:
    """Differences first, then agreements, each with the closest wording first."""
    statement = (
        select(ClaimPair)
        .order_by(ClaimPair.verdict.desc(), ClaimPair.similarity.desc(), ClaimPair.id)
        .limit(limit)
    )
    if report_ids is not None:
        statement = statement.where(
            ClaimPair.left_report.in_(report_ids), ClaimPair.right_report.in_(report_ids)
        )
    return [
        {
            "verdict": pair.verdict,
            "reason": pair.reason,
            "topic": pair.topic,
            "left": {
                "report_id": pair.left_report,
                "page": pair.left_page,
                "quote": pair.left_quote,
            },
            "right": {
                "report_id": pair.right_report,
                "page": pair.right_page,
                "quote": pair.right_quote,
            },
        }
        for pair in session.scalars(statement)
    ]


def related_reports(session: Session, report_id: str, limit: int = 3) -> list[dict]:
    """Reports with the most shared topics. A topic that few reports discuss counts for more."""
    scores: dict[str, float] = defaultdict(float)
    topics: dict[str, list[str]] = defaultdict(list)
    for node, edges in _topic_edges(session).items():
        ids = {edge.report_id for edge in edges}
        if report_id in ids:
            for other in ids - {report_id}:
                scores[other] += 1 / (len(ids) - 1)
                topics[other].append(node.label)
    best = sorted(scores, key=lambda other: (-scores[other], other))[:limit]
    titles = dict(session.execute(select(Report.id, Report.title).where(Report.id.in_(best))).all())
    return [{"id": other, "title": titles[other], "topics": topics[other]} for other in best]


def graph(session: Session) -> dict:
    """Reports, and the names and topics that link to most of them.

    A topic that belongs to one report connects nothing, so only shared topics are included.
    """
    edges = list(session.scalars(select(Edge).order_by(Edge.id)))
    degree: dict[int, int] = defaultdict(int)
    for edge in edges:
        degree[edge.node_id] += 1
    useful = [
        node
        for node in session.scalars(select(Node).order_by(Node.id))
        if degree[node.id] > (node.kind == "topic")
    ]
    kept = sorted(useful, key=lambda node: -degree[node.id])[:MAX_GRAPH_NODES]
    nodes = {node.id: node for node in kept}
    reports = session.execute(select(Report.id, Report.title).order_by(Report.added_at)).all()
    return {
        "nodes": [
            {"id": report_id, "kind": "report", "label": title} for report_id, title in reports
        ]
        + [{"id": str(node.id), "kind": node.kind, "label": node.label} for node in nodes.values()],
        "links": [
            {
                "source": edge.report_id,
                "target": str(edge.node_id),
                "relation": edge.relation,
                "mentions": edge.mentions,
                "page": edge.page,
                "quote": edge.quote,
            }
            for edge in edges
            if edge.node_id in nodes
        ],
        "left_out": len(useful) - len(kept),
    }


def totals(session: Session) -> dict[str, int]:
    def count(statement) -> int:
        return session.scalar(statement) or 0

    return {
        "reports": count(select(func.count(Report.id))),
        "pages": count(select(func.count(Page.id))),
        "passages": count(select(func.count(Chunk.id))),
        "agreements": count(
            select(func.count(ClaimPair.id)).where(ClaimPair.verdict == "agreement")
        ),
        "differences": count(
            select(func.count(ClaimPair.id)).where(ClaimPair.verdict == "difference")
        ),
    }


def sources_differ(answer: Answer) -> str | None:
    """Why two of the quoted sources disagree, when they do."""
    for first, second in combinations(answer.statements, 2):
        verdict = judge(first.quote, second.quote) if first.report_id != second.report_id else None
        if verdict and verdict.kind == "difference":
            return verdict.reason
    return None
