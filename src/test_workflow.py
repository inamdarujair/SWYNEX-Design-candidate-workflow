import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("validator", ROOT / "src" / "validate_dataset.py")
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)

def test_recruiter_can_move_pending_to_closed():
    ok, _ = v.transition({"status":"pending"}, "recruiter", "closed")
    assert ok

def test_viewer_cannot_change_status():
    ok, message = v.transition({"status":"pending"}, "viewer", "closed")
    assert not ok and "only recruiter" in message

def test_closed_is_terminal():
    ok, message = v.transition({"status":"closed"}, "recruiter", "open")
    assert not ok and "not allowed" in message

if __name__ == "__main__":
    tests = [test_recruiter_can_move_pending_to_closed, test_viewer_cannot_change_status, test_closed_is_terminal]
    for t in tests:
        t()
        print(f"PASS {t.__name__}")
    print(f"{len(tests)} workflow permission tests passed.")
