import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.tests.conftest import signed_in


@pytest.fixture
def dist(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>the app</html>")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)")
    return tmp_path


def client_for(dist, host="127.0.0.1", **kw):
    return TestClient(create_app(dist), base_url=f"http://{host}", **kw)


def test_deep_links_get_index_html_without_signing_in(test_db, dist):
    with client_for(dist) as c:
        for path in ("/", "/deals/7", "/organizations"):
            r = c.get(path, headers={"Accept": "text/html"})  # as a browser asks
            assert r.status_code == 200
            assert "the app" in r.text
        assert c.get("/assets/app.js").text == "console.log(1)"
        assert c.get("/assets/missing.js").status_code == 404


def test_unknown_api_address_is_404_not_index_html(test_db, dist):
    with client_for(dist, headers=signed_in()) as c:
        assert c.get("/api/nothing").status_code == 404
        assert c.post("/api/nothing/deeper").status_code == 404
        assert c.get("/api/health").status_code == 200


def test_unknown_api_address_still_needs_sign_in(test_db, dist):
    with client_for(dist) as c:
        assert c.get("/api/nothing").status_code == 401


def test_render_host_is_accepted_and_others_refused(test_db, dist, monkeypatch):
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.com")
    with client_for(dist, host="accountable.onrender.com", headers=signed_in()) as c:
        assert c.get("/api/health").status_code == 200
    with client_for(dist, host="evil.example", headers=signed_in()) as c:
        assert c.get("/api/health").status_code == 400


def test_without_a_build_the_app_is_api_only(test_db, tmp_path):
    with TestClient(create_app(tmp_path / "missing"), base_url="http://127.0.0.1") as c:
        assert c.get("/").status_code == 404


def test_start_is_refused_without_a_supabase_url(test_db, monkeypatch):
    monkeypatch.delenv("SUPABASE_URL")
    with (
        pytest.raises(RuntimeError, match="SUPABASE_URL"),
        TestClient(create_app(None)),
    ):
        pass
