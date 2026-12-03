
from flask import Flask, jsonify, request
from flask_cors import CORS
from db import get_connection

app = Flask(__name__)
CORS(app)


@app.route("/")
def home():
    return jsonify({"message": "MovieVault Backend is Running!"})


# =====================================
# MOVIES APIs
# =====================================

# Get all movies
@app.route("/movies", methods=["GET"])
def get_movies():
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM movies")
    movies = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(movies)


# Add movie - Store name in UPPERCASE
@app.route("/movies", methods=["POST"])
def add_movie():
    data = request.get_json()

    name = data.get("name", "").strip().upper()
    genre = data.get("genre")

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO movies (name, genre, status) VALUES (%s, %s, %s)",
        (name, genre, "pending")
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Movie added successfully!"})


# Mark movie completed
@app.route("/movies/<int:movie_id>", methods=["PUT"])
def update_movie(movie_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "UPDATE movies SET status = 'completed' WHERE id = %s",
        (movie_id,)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Movie marked as completed!"})


# Delete movie
@app.route("/movies/<int:movie_id>", methods=["DELETE"])
def delete_movie(movie_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "DELETE FROM movies WHERE id = %s",
        (movie_id,)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Movie deleted successfully!"})


# =====================================
# THEATRE APIs
# =====================================

# Add theatre movie - Store name in UPPERCASE
@app.route("/theatre", methods=["POST"])
def add_theatre_movie():
    data = request.get_json()

    movie_name = data.get("movie_name", "").strip().upper()
    planned_date = data.get("planned_date")

    if not movie_name or not planned_date:
        return jsonify({"error": "Movie name and date are required"}), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO theatre (movie_name, planned_date, status)
        VALUES (%s, %s, %s)
        """,
        (movie_name, planned_date, "planned")
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Theatre movie added successfully!"})


# Get all theatre movies
@app.route("/theatre", methods=["GET"])
def get_theatre_movies():
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM theatre ORDER BY planned_date")
    theatre_movies = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(theatre_movies)


# Update theatre movie status
# went = Watched in Theatre
# didnt_go = Still a reminder
@app.route("/theatre/<int:theatre_id>/<string:action>", methods=["PUT"])
def theatre_movie_action(theatre_id, action):

    if action not in ["went", "didnt_go"]:
        return jsonify({"error": "Invalid action"}), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        UPDATE theatre
        SET status = %s
        WHERE id = %s
        """,
        (action, theatre_id)
    )

    conn.commit()

    if cursor.rowcount == 0:
        cursor.close()
        conn.close()
        return jsonify({"error": "Theatre movie not found"}), 404

    cursor.close()
    conn.close()

    return jsonify({
        "message": "Theatre movie status updated!",
        "status": action
    })


# Delete theatre movie
@app.route("/theatre/<int:theatre_id>", methods=["DELETE"])
def delete_theatre_movie(theatre_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "DELETE FROM theatre WHERE id = %s",
        (theatre_id,)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Theatre movie deleted successfully!"})
if __name__ == "__main__":
    import os
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000))
    )