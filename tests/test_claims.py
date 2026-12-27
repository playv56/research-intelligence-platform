import pytest

from backend.pipeline.claims import judge
from backend.pipeline.names import organisations, places
from backend.text import direction, quantities


@pytest.mark.parametrize(
    ("sentence", "expected"),
    [
        (
            "It rose from 34 percent to 61 percent in 2040.",
            [(34, "percent", False), (61, "percent", False)],
        ),
        ("Demand fell by 18% in the 45 buildings.", [(18, "percent", True)]),
        ("New packs cost 38 percent less.", [(38, "percent", True)]),
        ("It cost 1,365 crowns per tonne.", [(1365, "crown per tonne", False)]),
        ("About 3.5 million people took 14 weeks.", [(3.5e6, "", False), (14, "week", False)]),
        ("The 212 sites opened in 2039.", []),
        (
            "It was -3 degrees at night, and 2-4 degrees at noon.",
            [(-3, "degree", False), (4, "degree", False)],
        ),
    ],
)
def test_quantities(sentence, expected):
    assert [(q.value, q.unit, q.is_change) for q in quantities(sentence)] == expected


def test_direction():
    assert direction("Collection improved in every district.") == 1
    assert direction("The cost decreased again.") == -1
    assert direction("The cost is known.") == 0


@pytest.mark.parametrize(
    ("left", "right", "verdict"),
    [
        (
            "Reflective roofs reduced cooling demand by 18 percent in monitored buildings.",
            "Reflective roofs reduced cooling demand by 4 percent in surveyed buildings.",
            "difference",
        ),
        (
            "The battery collection rate rose from 34 percent to 61 percent.",
            "The scheme raised the battery collection rate to 60 percent.",
            "agreement",
        ),
        (
            "Bus passenger numbers in the harbour district increased.",
            "Bus passenger numbers in the harbour district decreased.",
            "difference",
        ),
        (
            "Bus passenger numbers rose by 5 percent in the harbour district.",
            "Bus passenger numbers fell by 5 percent in the harbour district.",
            "difference",
        ),
        (
            "The average winter temperature at the harbour station was -4 degrees.",
            "The average winter temperature at the harbour station was 4 degrees.",
            "difference",
        ),
        (
            "The average winter temperature at the harbour station was -10 degrees.",
            "The average winter temperature at the harbour station was -9.5 degrees.",
            "agreement",
        ),
        # The numbers are 17 percent apart, which is more than the tolerance.
        (
            "Night ferries carried 18 percent of all harbour passengers.",
            "Night ferries carried 15 percent of all harbour passengers.",
            "difference",
        ),
        # Too few words in common to know that the subject is the same.
        ("Costs fell by 5 percent.", "Costs fell by 9 percent.", None),
        # A share and a length say nothing about each other.
        (
            "Short training courses reached 40 percent of staff.",
            "Short training courses for staff took 40 hours.",
            None,
        ),
        # Same unit, different subject.
        (
            "Small shops received 48 percent of all returned batteries.",
            "Tested batteries kept 71 percent of their capacity.",
            None,
        ),
    ],
)
def test_judge(left, right, verdict):
    forward, backward = judge(left, right), judge(right, left)
    assert (forward and forward.kind) == verdict
    assert (backward and backward.kind) == verdict


def test_names():
    text = (
        "The Quill Bay Marine Observatory works in Quill Bay. Quill Bay lies in Velmora. "
        "Trade across Velmora grew in March 2041. The Institute for Port Studies agreed. "
        "One ship sailed to a port in Norvale."
    )
    assert organisations(text) == ["Quill Bay Marine Observatory", "Institute for Port Studies"]
    assert places(text) == ["Quill Bay", "Velmora"]
