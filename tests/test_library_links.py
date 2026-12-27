from collections import Counter
from pathlib import Path

from sqlalchemy import select

from backend.demo.build import REPORTS
from backend.pipeline.runner import IncomingFile
from backend.storage.database import Edge, Node


def snapshot(client) -> dict:
    """Everything that links reports, by title and without ids."""
    titles = {r["id"]: r["title"] for r in client.get("/api/reports").json()}
    comparison = client.get("/api/compare", params={"ids": list(titles)}).json()
    return {
        "pairs": {
            (pair["verdict"], *sorted((pair["left"]["quote"], pair["right"]["quote"])))
            for pair in comparison["pairs"]
        },
        "topics": {
            topic["label"]: {titles[mention["report_id"]] for mention in topic["mentions"]}
            for topic in comparison["topics"]
        },
    }


def test_the_library_finds_the_planned_agreement_and_the_contradiction(demo):
    pairs = snapshot(demo)["pairs"]
    [difference] = [pair for pair in pairs if pair[0] == "difference"]
    assert "1.55 billion crowns" in difference[1]
    assert "1.92 billion crowns" in difference[2]
    [agreement] = [pair for pair in pairs if pair[0] == "agreement"]
    assert all("1.4 percent of national output" in quote for quote in agreement[1:])


def test_differences_are_listed_first(demo):
    pairs = demo.get("/api/overview").json()["pairs"]
    assert [pair["verdict"] for pair in pairs] == ["difference", "agreement"]


def test_related_reports_share_the_most_topics(demo):
    related = demo.get("/api/reports/startup-cities-report").json()["related"]
    assert [other["id"] for other in related] == ["venture-capital-monitor"]
    assert related[0]["topics"] == ["deep technology", "venture investment"]


def test_reports_can_arrive_in_any_order(demo, start):
    files = sorted(REPORTS.glob("*.pdf"), reverse=True)
    client = start()
    jobs = client.app.state.services.jobs
    jobs.add_files("upload", "reversed", [IncomingFile(p.name, p.read_bytes()) for p in files])
    jobs.wait()
    expected, actual = snapshot(demo), snapshot(client)
    assert actual["pairs"] == expected["pairs"]

    # The first report decides whether a label is singular or plural.
    def topics(result: dict) -> dict:
        return {label.removesuffix("s"): titles for label, titles in result["topics"].items()}

    assert topics(actual) == topics(expected)


def test_comparison_covers_only_the_chosen_reports(demo):
    chosen = ["startup-cities-report", "venture-capital-monitor"]
    result = demo.get("/api/compare", params={"ids": chosen}).json()
    assert [pair["verdict"] for pair in result["pairs"]] == ["difference"]
    assert {m["report_id"] for topic in result["topics"] for m in topic["mentions"]} == set(chosen)

    assert demo.get("/api/compare", params={"ids": chosen[:1]}).status_code == 422
    assert demo.get("/api/compare", params={"ids": [chosen[0], "missing"]}).status_code == 404


def test_graph_links_carry_evidence(demo):
    graph = demo.get("/api/graph").json()
    nodes = {node["id"]: node for node in graph["nodes"]}
    assert {node["kind"] for node in nodes.values()} == {"report", "organisation", "place", "topic"}
    for link in graph["links"]:
        assert nodes[link["source"]]["kind"] == "report"
        page = demo.get(f"/api/reports/{link['source']}/pages/{link['page']}").json()
        assert link["quote"] in page["text"]
    degree = Counter(link["target"] for link in graph["links"])
    assert all(degree[key] > 1 for key, node in nodes.items() if node["kind"] == "topic")
    published = [link for link in graph["links"] if link["relation"] == "published by"]
    assert len(published) == len(list(Path(REPORTS).glob("*.pdf")))


def test_a_large_graph_keeps_the_nodes_with_the_most_links(demo, monkeypatch):
    everything = demo.get("/api/graph").json()
    assert everything["left_out"] == 0
    others = [node for node in everything["nodes"] if node["kind"] != "report"]

    monkeypatch.setattr("backend.retrieval.insights.MAX_GRAPH_NODES", 3)
    graph = demo.get("/api/graph").json()
    kept = [node["id"] for node in graph["nodes"] if node["kind"] != "report"]
    assert len(kept) == 3
    assert graph["left_out"] == len(others) - 3
    counts = Counter(link["target"] for link in everything["links"])
    assert min(counts[node] for node in kept) >= max(
        counts[node["id"]] for node in others if node["id"] not in kept
    )
    assert {link["target"] for link in graph["links"]} == set(kept)


def test_deleting_a_report_removes_its_links(start):
    client = start()
    services = client.app.state.services
    names = ["startup-cities-report.pdf", "venture-capital-monitor.pdf"]
    files = [IncomingFile(name, (REPORTS / name).read_bytes()) for name in names]
    services.jobs.add_files("upload", "two reports", files)
    services.jobs.wait()
    before = client.get("/api/overview").json()
    assert before["totals"]["differences"] == 1
    report = next(r for r in client.get("/api/reports").json() if "Startup" in r["title"])
    file = services.pipeline.file_path(report["id"])
    assert file.exists()

    assert client.delete(f"/api/reports/{report['id']}").status_code == 204
    assert not file.exists()
    after = client.get("/api/overview").json()
    assert after["totals"]["differences"] == 0
    assert after["totals"]["reports"] == 1
    results = client.get("/api/search", params={"q": "startup ecosystem"}).json()
    assert report["id"] not in {result["report_id"] for result in results}
    labels = {node["label"] for node in client.get("/api/graph").json()["nodes"]}
    assert report["title"] not in labels
    with services.sessions() as session:
        linked = select(Edge.node_id)
        assert session.scalars(select(Node.key).where(Node.id.not_in(linked))).all() == []
    assert client.get(f"/api/reports/{report['id']}").status_code == 404
