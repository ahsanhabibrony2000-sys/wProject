"""Attendence Management System — local Flask + SQLite server."""
from flask import Flask, jsonify, request, send_from_directory
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATABASE = ROOT / "attendance.db"
app = Flask(__name__, static_folder=str(ROOT), static_url_path="")


def connection():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row
    return db


def initialise_database():
    with connection() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS students (
              id TEXT PRIMARY KEY, name TEXT NOT NULL, student_id TEXT NOT NULL,
              email TEXT NOT NULL, class_name TEXT NOT NULL, color TEXT NOT NULL,
              biometric TEXT
            );
            CREATE TABLE IF NOT EXISTS attendance (
              date TEXT NOT NULL, student_id TEXT NOT NULL, status TEXT NOT NULL,
              PRIMARY KEY (date, student_id),
              FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS classes (
              name TEXT PRIMARY KEY
            );
        """)


@app.get("/api/state")
def get_state():
    with connection() as db:
        students = [dict(row) for row in db.execute("SELECT * FROM students ORDER BY name")]
        classes = [row["name"] for row in db.execute("SELECT name FROM classes ORDER BY name")]
        records = {}
        for row in db.execute("SELECT date, student_id, status FROM attendance"):
            records.setdefault(row["date"], {})[row["student_id"]] = row["status"]
    if not classes:
        classes = sorted({student["class_name"] for student in students})
    return jsonify({"students": [{"id": s["id"], "name": s["name"], "sid": s["student_id"], "email": s["email"], "class": s["class_name"], "color": s["color"], "biometric": s["biometric"]} for s in students], "records": records, "classes": classes})


@app.put("/api/state")
def save_state():
    payload = request.get_json(silent=True) or {}
    students = payload.get("students", [])
    records = payload.get("records", {})
    classes = payload.get("classes", [])
    if not isinstance(students, list) or not isinstance(records, dict) or not isinstance(classes, list):
        return jsonify({"error": "Invalid data"}), 400
    with connection() as db:
        db.execute("DELETE FROM classes")
        for name in sorted({str(name).strip() for name in classes if str(name).strip()}):
            db.execute("INSERT INTO classes (name) VALUES (?)", (name,))
        incoming_ids = [s.get("id") for s in students if s.get("id")]
        if incoming_ids:
            marks = ",".join("?" for _ in incoming_ids)
            db.execute(f"DELETE FROM students WHERE id NOT IN ({marks})", incoming_ids)
        else:
            db.execute("DELETE FROM students")
        for s in students:
            db.execute("""INSERT INTO students (id,name,student_id,email,class_name,color,biometric)
                VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
                name=excluded.name, student_id=excluded.student_id, email=excluded.email,
                class_name=excluded.class_name, color=excluded.color, biometric=excluded.biometric""",
                (s.get("id"), s.get("name"), s.get("sid"), s.get("email"), s.get("class"), s.get("color"), s.get("biometric")))
        db.execute("DELETE FROM attendance")
        for date, daily in records.items():
            if isinstance(daily, dict):
                for student_id, status in daily.items():
                    if status in ("present", "late", "absent"):
                        db.execute("INSERT OR REPLACE INTO attendance (date,student_id,status) VALUES (?,?,?)", (date, student_id, status))
    return jsonify({"saved": True})


@app.get("/")
def home():
    return send_from_directory(ROOT, "index.html")


if __name__ == "__main__":
    initialise_database()
    app.run(host="127.0.0.1", port=5000, debug=True)
