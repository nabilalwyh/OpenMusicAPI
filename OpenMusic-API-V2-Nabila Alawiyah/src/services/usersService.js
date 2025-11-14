const autoBind = require("auto-bind");
const { nanoid } = require("nanoid");
const bcrypt = require("bcrypt");
const InvariantError = require("../exceptions/InvariantError");
const NotFoundError = require("../exceptions/NotFoundError");

/**
 * Service untuk mengelola data user.
 */
class UsersService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async addUserService(username, fullname, password) {
    const userId = "user-" + nanoid(16);
    const hash = await bcrypt.hash(password, 10);

    const existCheck = await this._pool.query({
      text: "SELECT id FROM t_users WHERE username = $1",
      values: [username],
    });

    if (existCheck.rows.length) throw new InvariantError("Username sudah digunakan");

    const result = await this._pool.query({
      text: "INSERT INTO t_users (id, username, fullname, password) VALUES ($1, $2, $3, $4) RETURNING id",
      values: [userId, username, fullname, hash],
    });

    if (!result.rows.length) throw new InvariantError("User gagal ditambahkan");
    return result.rows[0].id;
  }

  async getUserByNameService(searchQuery) {
    const query = {
      text: "SELECT id, username, fullname FROM t_users WHERE username ILIKE $1 OR fullname ILIKE $2",
      values: [`%${searchQuery}%`, `%${searchQuery}%`],
    };

    const result = await this._pool.query(query);
    if (!result.rows.length) throw new NotFoundError("User tidak ditemukan");

    return result.rows;
  }
}

module.exports = UsersService;
