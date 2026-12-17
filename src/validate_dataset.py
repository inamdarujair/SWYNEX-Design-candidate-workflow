#!/usr/bin/env python3
from pathlib import Path
import argparse, json, re
import pandas as pd

REQUIRED = ["application_id", "role", "status", "submitted_date", "reviewer_role"]
VALID_ROLES = {"owner", "agent", "requester"}
VALID_STATUSES = {"open", "pending", "closed"}
VALID_REVIEWERS = {"recruiter", "viewer"}
ALLOWED = {"open": {"pending", "closed"}, "pending": {"open", "closed"}, "closed": set()}

def validate_record(row, seen=None):
    errors = []
    for field in REQUIRED:
        if field not in row or pd.isna(row.get(field)) or str(row.get(field)).strip() == "":
            errors.append(f"missing_required:{field}")
    if errors: return errors
    if not re.fullmatch(r"APPLICATION-\d{4}", str(row["application_id"])):
        errors.append("invalid_application_id_format")
    if row["role"] not in VALID_ROLES: errors.append("invalid_role")
    if row["status"] not in VALID_STATUSES: errors.append("invalid_status")
    if row["reviewer_role"] not in VALID_REVIEWERS: errors.append("invalid_reviewer_role")
    if seen is not None and row["application_id"] in seen: errors.append("duplicate_application_id")
    return errors

def transition(row, actor_role, new_status):
    if actor_role != "recruiter": return False, "DENIED: only recruiter can change status"
    current = row.get("status")
    if current not in VALID_STATUSES or new_status not in VALID_STATUSES:
        return False, "DENIED: unknown status"
    if current == new_status: return True, "ACCEPTED: no-op"
    if new_status not in ALLOWED[current]: return False, f"DENIED: transition {current}->{new_status} not allowed"
    return True, f"ACCEPTED: {current}->{new_status}"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default="data/practice-data-original.csv")
    ap.add_argument("--output", default="output/processed-applications.csv")
    ap.add_argument("--report", default="output/validation-summary.json")
    args = ap.parse_args()
    src=Path(args.input); out=Path(args.output); report=Path(args.report)
    out.parent.mkdir(parents=True,exist_ok=True); report.parent.mkdir(parents=True,exist_ok=True)
    df=pd.read_csv(src,dtype=str,keep_default_na=False)
    missing=[c for c in REQUIRED if c not in df.columns]
    if missing: raise SystemExit(f"Missing columns: {missing}")
    seen=set(); errors=[]
    for _,r in df.iterrows():
        e=validate_record(r.to_dict(),seen)
        if r["application_id"] in seen: e.append("duplicate_application_id")
        seen.add(r["application_id"]); errors.append(sorted(set(e)))
    date_warnings=[not bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}(T.*)?",v)) for v in df["submitted_date"]]
    df["validation_result"]=["PASS" if not e else "FAIL" for e in errors]
    df["validation_notes"]=[";".join([*e, *(["submitted_date_not_iso_placeholder_preserved"] if w else [])]) for e,w in zip(errors,date_warnings)]
    df.to_csv(out,index=False)
    summary={"input_file":str(src),"records":len(df),"valid_structure_records":sum(not e for e in errors),
             "records_with_errors":sum(bool(e) for e in errors),"records_with_date_warnings":sum(date_warnings),
             "note":"All supplied placeholder dates were preserved and flagged; they were not silently converted."}
    report.write_text(json.dumps(summary,indent=2)); print(json.dumps(summary,indent=2))
if __name__=="__main__": main()
