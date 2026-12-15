def search(client, q):
    r = client.get("/api/search", params={"q": q})
    assert r.status_code == 200
    return r.json()


def names(found):
    return [r["name"] for r in found]


def test_finds_part_of_a_name_in_any_case_on_every_type(client, make):
    org = make.org("Northwind Logistics")
    make.contact(org, "Priya Northrop")
    make.deal(org, name="Big NORTH rollout")
    found = search(client, "nOrTh")
    assert names(found["organizations"]) == ["Northwind Logistics"]
    assert names(found["contacts"]) == ["Priya Northrop"]
    assert names(found["deals"]) == ["Big NORTH rollout"]
    assert set(found["organizations"][0]) == {"id", "name"}


def test_accents_are_ignored_either_way(client, make):
    make.org("Café Zoë")
    assert names(search(client, "CAFE ZOE")["organizations"]) == ["Café Zoë"]
    assert names(search(client, "café")["organizations"]) == ["Café Zoë"]


def test_percent_and_underscore_are_ordinary_characters(client, make):
    for name in ("100% Pure", "A_B Ltd", "Plain"):
        make.org(name)
    assert names(search(client, "%")["organizations"]) == ["100% Pure"]
    assert names(search(client, "_")["organizations"]) == ["A_B Ltd"]


def test_five_per_type_in_name_order(client, make):
    for name in "gfedcba":
        make.org(f"Org {name}")
    assert names(search(client, "org")["organizations"]) == [
        f"Org {n}" for n in "abcde"
    ]


def test_blank_query_gives_empty_lists(client, make):
    make.org("Acme")
    empty = {"organizations": [], "contacts": [], "deals": []}
    assert search(client, "") == empty
    assert search(client, "   ") == empty
    assert client.get("/api/search").json() == empty


def test_no_match_gives_empty_lists(client, make):
    make.org("Acme")
    assert search(client, "zzz")["organizations"] == []
