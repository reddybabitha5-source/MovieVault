import os
import mysql.connector

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def get_connection():
    ca_path = os.environ.get("DB_SSL_CA")

    if not ca_path or not os.path.exists(ca_path):
        ca_path = os.path.join(BASE_DIR, "ca.pem")

    connection = mysql.connector.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        user=os.environ.get("DB_USER", "root"),
        password=os.environ.get("DB_PASSWORD", ""),
        database=os.environ.get("DB_NAME", "movievault"),
        port=int(os.environ.get("DB_PORT", 3306)),
        ssl_ca=ca_path,
        ssl_verify_cert=True
    )

    return connection


if __name__ == "__main__":
    try:
        connection = get_connection()
        print("MySQL Connected Successfully!")
        connection.close()
    except Exception as error:
        print("Connection Failed:", error)