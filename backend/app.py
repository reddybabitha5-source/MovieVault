from werkzeug.security import generate_password_hash, check_password_hash
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from db import get_connection
import os
import mysql.connector

app = Flask(__name__)
CORS(app)

# ====================
# =================
# JWT CONFIGURATION
# =====================================

app.config["JWT_SECRET_KEY"] = os.environ.get(
    "JWT_SECRET_KEY",
    "movievault-development-secret-change-this"
)

jwt = JWTManager(app)


# =====================================
# HOME API
# =====================================

@app.route("/")
def home():
    return jsonify({
        "message": "MovieVault Backend is Running!"
    })


# =====================================
# USER REGISTER API
# =====================================


@app.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters"
        }), 400

    hashed_password = generate_password_hash(password)

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO users (username, email, password)
            VALUES (%s, %s, %s)
            """,
            (email, email, hashed_password)
        )

        conn.commit()

        return jsonify({
            "message": "Registration successful!"
        }), 201

    except mysql.connector.errors.IntegrityError:
        conn.rollback()
        app.logger.exception("Registration constraint error")

        return jsonify({
            "error": "Email or username already exists"
        }), 409

    except Exception:
        conn.rollback()
        app.logger.exception("Registration database error")

        return jsonify({
            "error": "Registration failed due to a server error"
        }), 500

    finally:
        cursor.close()
        conn.close()

# =====================================
# USER LOGIN API
# =====================================

@app.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        """
        SELECT id, email, password
        FROM users
        WHERE email = %s
        """,
        (email,)
    )

    user = cursor.fetchone()

    cursor.close()
    conn.close()

    if user and check_password_hash(user["password"], password):

        access_token = create_access_token(
            identity=str(user["id"])
        )

        return jsonify({
            "message": "Login successful!",
            "user_id": user["id"],
            "email": user["email"],
            "access_token": access_token
        })

    return jsonify({
        "error": "Invalid email or password"
    }), 401


# =====================================
# MOVIES APIs
# =====================================

# Get logged-in user's movies
@app.route("/movies", methods=["GET"])
@jwt_required()
def get_movies():
    user_id = int(get_jwt_identity())

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        "SELECT * FROM movies WHERE user_id = %s",
        (user_id,)
    )

    movies = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(movies)


# Add movie for logged-in user
@app.route("/movies", methods=["POST"])
@jwt_required()
def add_movie():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    name = data.get("name", "").strip().upper()
    genre = data.get("genre")

    if not name or not genre:
        return jsonify({
            "error": "Movie name and genre are required"
        }), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO movies (name, genre, status, user_id)
        VALUES (%s, %s, %s, %s)
        """,
        (name, genre, "pending", user_id)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({
        "message": "Movie added successfully!"
    }), 201


# Mark user's movie completed
@app.route("/movies/<int:movie_id>", methods=["PUT"])
@jwt_required()
def update_movie(movie_id):
    user_id = int(get_jwt_identity())

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        UPDATE movies
        SET status = 'completed'
        WHERE id = %s AND user_id = %s
        """,
        (movie_id, user_id)
    )

    conn.commit()

    if cursor.rowcount == 0:
        cursor.close()
        conn.close()

        return jsonify({
            "error": "Movie not found"
        }), 404

    cursor.close()
    conn.close()

    return jsonify({
        "message": "Movie marked as completed!"
    })


# Delete user's movie
@app.route("/movies/<int:movie_id>", methods=["DELETE"])
@jwt_required()
def delete_movie(movie_id):
    user_id = int(get_jwt_identity())

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        DELETE FROM movies
        WHERE id = %s AND user_id = %s
        """,
        (movie_id, user_id)
    )

    conn.commit()

    if cursor.rowcount == 0:
        cursor.close()
        conn.close()

        return jsonify({
            "error": "Movie not found"
        }), 404

    cursor.close()
    conn.close()

    return jsonify({
        "message": "Movie deleted successfully!"
    })


# =====================================
# THEATRE APIs
# =====================================

# Add theatre movie for logged-in user
@app.route("/theatre", methods=["POST"])
@jwt_required()
def add_theatre_movie():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    movie_name = data.get("movie_name", "").strip().upper()
    planned_date = data.get("planned_date")

    if not movie_name or not planned_date:
        return jsonify({
            "error": "Movie name and date are required"
        }), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO theatre (movie_name, planned_date, status, user_id)
        VALUES (%s, %s, %s, %s)
        """,
        (movie_name, planned_date, "planned", user_id)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({
        "message": "Theatre movie added successfully!"
    }), 201


# Get logged-in user's theatre movies
@app.route("/theatre", methods=["GET"])
@jwt_required()
def get_theatre_movies():
    user_id = int(get_jwt_identity())

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        """
        SELECT * FROM theatre
        WHERE user_id = %s
        ORDER BY planned_date
        """,
        (user_id,)
    )

    theatre_movies = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(theatre_movies)


# Update theatre movie status
# went = Watched in Theatre
# didnt_go = Still a reminder
@app.route("/theatre/<int:theatre_id>/<string:action>", methods=["PUT"])
@jwt_required()
def theatre_movie_action(theatre_id, action):
    user_id = int(get_jwt_identity())

    if action not in ["went", "didnt_go"]:
        return jsonify({
            "error": "Invalid action"
        }), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        UPDATE theatre
        SET status = %s
        WHERE id = %s AND user_id = %s
        """,
        (action, theatre_id, user_id)
    )

    conn.commit()

    if cursor.rowcount == 0:
        cursor.close()
        conn.close()

        return jsonify({
            "error": "Theatre movie not found"
        }), 404

    cursor.close()
    conn.close()

    return jsonify({
        "message": "Theatre movie status updated!",
        "status": action
    })


# Delete logged-in user's theatre movie
@app.route("/theatre/<int:theatre_id>", methods=["DELETE"])
@jwt_required()
def delete_theatre_movie(theatre_id):
    user_id = int(get_jwt_identity())

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        DELETE FROM theatre
        WHERE id = %s AND user_id = %s
        """,
        (theatre_id, user_id)
    )

    conn.commit()

    if cursor.rowcount == 0:
        cursor.close()
        conn.close()

        return jsonify({
            "error": "Theatre movie not found"
        }), 404

    cursor.close()
    conn.close()

    return jsonify({
        "message": "Theatre movie deleted successfully!"
    })


# =====================================
# RUN SERVER
# =====================================

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000))
    )
