const autoBind = require("auto-bind");
const AuthenticationError = require("../exceptions/AuthenticationError");
const InvariantError = require("../exceptions/InvariantError");
const bcrypt = require("bcrypt");

const {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
} = require("../tokenize/TokenManager");
const { nanoid } = require("nanoid");

class AuthenticationsService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async authenticateUser(loginName, secretPassword) {
    const selectUserQuery = {
      text: `SELECT id, password FROM t_users WHERE username = $1`,
      values: [loginName],
    };

    const selectResult = await this._pool.query(selectUserQuery);

    if (!selectResult.rows.length) {
      throw new AuthenticationError("Invalid credentials provided");
    }

    const { id, password: encryptedPassword } = selectResult.rows[0];

    const passwordMatch = await bcrypt.compare(
      secretPassword,
      encryptedPassword
    );

    if (!passwordMatch) {
      throw new AuthenticationError("Invalid credentials provided");
    }

    return this.generateTokenPair(id, loginName);
  }

  async generateNewAccessToken(refreshToken) {
    const selectRefreshTokenQuery = {
      text: "SELECT user_id FROM t_tokens WHERE token = $1",
      values: [refreshToken],
    };

    const refreshTokenResult = await this._pool.query(selectRefreshTokenQuery);

    if (!refreshTokenResult.rows.length) {
      throw new InvariantError("Refresh token not found");
    }

    verifyRefreshToken(refreshToken);

    return {
      accessToken: generateAccessToken({
        userId: refreshTokenResult.rows[0].user_id,
      }),
    };
  }

  async generateTokenPair(userIdentifier, loginName) {
    const accessToken = generateAccessToken({
      userId: userIdentifier,
      username: loginName,
    });
    const refreshToken = generateRefreshToken({
      userId: userIdentifier,
      username: loginName,
    });

    const insertTokenQuery = {
      text: `
        INSERT INTO t_tokens (id, user_id, token)
        VALUES ($1, $2, $3) RETURNING id
        `,
      values: ["token-" + nanoid(16), userIdentifier, refreshToken],
    };

    const insertResult = await this._pool.query(insertTokenQuery);

    if (!insertResult.rows.length) {
      return null;
    }

    return {
      accessToken,
      refreshToken,
    };
  }

  async removeRefreshToken(refreshToken) {
    const deleteTokenQuery = {
      text: "DELETE FROM t_tokens WHERE token = $1 RETURNING id",
      values: [refreshToken],
    };

    const deleteResult = await this._pool.query(deleteTokenQuery);

    if (!deleteResult.rows.length) {
      return null;
    }

    return deleteResult.rows[0].id;
  }
}

module.exports = AuthenticationsService;
