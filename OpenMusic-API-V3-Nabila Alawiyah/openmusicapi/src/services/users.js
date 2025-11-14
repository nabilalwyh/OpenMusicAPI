const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const InvariantError = require("../exceptions/InvariantError");
const NotFoundError = require("../exceptions/NotFoundError");
const bcrypt = require("bcrypt");

class UsersService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async createUser(loginName, displayName, secretPassword) {
    const userIdentifier = "user-" + nanoid(16);
    const encryptedPassword = await bcrypt.hash(secretPassword, 10);

    const checkUserQuery = {
      text: `SELECT id FROM t_users WHERE username = $1`,
      values: [loginName],
    };

    const existingUser = await this._pool.query(checkUserQuery);

    if (existingUser.rows.length) {
      throw new InvariantError("Failed to add user, username already taken");
    }

    const insertQuery = {
      text: `
          INSERT INTO t_users (id, username, fullname, password)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `,
      values: [userIdentifier, loginName, displayName, encryptedPassword],
    };

    const insertResult = await this._pool.query(insertQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add user");
    }

    return insertResult.rows[0].id;
  }

  async searchUsersByName(searchTerm) {
    const selectQuery = {
      text: `
      SELECT id, username, fullname
      FROM t_users
      WHERE username ILIKE $1 OR fullname ILIKE $2
    `,
      values: [`%${searchTerm}%`, `%${searchTerm}%`],
    };

    const selectResult = await this._pool.query(selectQuery);

    if (!selectResult.rows.length) {
      throw new NotFoundError("User not found");
    }

    return selectResult.rows;
  }
}

module.exports = UsersService;
