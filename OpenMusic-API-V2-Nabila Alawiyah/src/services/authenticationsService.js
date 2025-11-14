const autoBind = require("auto-bind");
const bcrypt = require("bcrypt");
const { nanoid } = require("nanoid");
const AuthenticationError = require("../exceptions/AuthenticationError");
const InvariantError = require("../exceptions/InvariantError");
const { verifyRefreshToken, generateAccessToken, generateRefreshToken } = require("../tokenize/TokenManager");

/**
 * Service untuk autentikasi user (login, token refresh, logout).
 */
class AuthenticationsService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async loginService(username, password) {
    const query = {
      text: "SELECT id, password FROM t_users WHERE username = $1",
      values: [username],
    };

    const result = await this._pool.query(query);
    if (!result.rows.length) throw new AuthenticationError("Kredensial yang Anda berikan salah");

    const { id, password: hashedPassword } = result.rows[0];
    const match = await bcrypt.compare(password, hashedPassword);
    if (!match) throw new AuthenticationError("Kredensial yang Anda berikan salah");

    return this.updateRefreshTokenService(id, username);
  }

  async getNewAccessTokenService(refreshToken) {
    const query = {
      text: "SELECT user_id FROM t_tokens WHERE token = $1",
      values: [refreshToken],
    };

    const tokenCheck = await this._pool.query(query);
    if (!tokenCheck.rows.length) throw new InvariantError("Refresh token tidak ditemukan");

    verifyRefreshToken(refreshToken);
    return { accessToken: generateAccessToken({ userId: tokenCheck.rows[0].user_id }) };
  }

  async updateRefreshTokenService(userId, username) {
    const accessToken = generateAccessToken({ userId, username });
    const refreshToken = generateRefreshToken({ userId, username });

    const query = {
      text: "INSERT INTO t_tokens (id, user_id, token) VALUES ($1, $2, $3) RETURNING id",
      values: ["token-" + nanoid(16), userId, refreshToken],
    };

    const result = await this._pool.query(query);
    if (!result.rows.length) return null;

    return { accessToken, refreshToken };
  }

  async deleteRefreshTokenService(refreshToken) {
    const query = {
      text: "DELETE FROM t_tokens WHERE token = $1 RETURNING id",
      values: [refreshToken],
    };

    const result = await this._pool.query(query);
    return result.rows.length ? result.rows[0].id : null;
  }
}

module.exports = AuthenticationsService;
