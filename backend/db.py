
import mysql.connector

def get_connection():

    connection = mysql.connector.connect(
        host="localhost",
        user="root",
        password="Babbi099",
        database="movievault"
    )

    return connection


if __name__ == "__main__":

    try:
        connection = get_connection()

        print("MySQL Connected Successfully!")

        connection.close()

    except Exception as error:
        print("Connection Failed:", error)
