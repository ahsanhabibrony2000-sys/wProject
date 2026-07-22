# Smart Attendance

## Run locally

1. Open this folder in VS Code.
2. Open the integrated terminal (`Ctrl + ``).
3. Install the required package once:
   ```powershell
   py -m pip install -r requirements.txt
   ```
4. Start the application:
   ```powershell
   py server.py
   ```
5. Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your browser.

The SQLite database is created automatically as `attendance.db`. It stores students, attendance records, and local face-recognition credential references. No face image, fingerprint, or biometric template is stored by this application.

> Use the server instead of Live Server so the database can save your changes.
