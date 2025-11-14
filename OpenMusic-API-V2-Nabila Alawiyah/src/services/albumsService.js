const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const NotFoundError = require("../exceptions/NotFoundError");
const InvariantError = require("../exceptions/InvariantError");

class AlbumsService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async addAlbumService({ name, year }) {
    const id = `album-${nanoid(16)}`;

    const query = {
      text: `
          INSERT INTO t_albums (id, name, year)
          VALUES ($1, $2, $3)
          RETURNING id;
        `,
      values: [id, name, year],
    };

    const { rows } = await this._pool.query(query);

    if (!rows || rows.length === 0) {
      throw new InvariantError("Gagal menambahkan data album");
    }

    return rows[0].id;
  }

  async getAllAlbumsService() {
    const query = "SELECT * FROM t_albums";
    const { rows } = await this._pool.query(query);
    return rows;
  }

  async getAlbumByIdService(albumId) {
    const albumQuery = {
      text: "SELECT * FROM t_albums WHERE id = $1",
      values: [albumId],
    };

    const songQuery = {
      text: "SELECT * FROM t_songs WHERE album_id = $1",
      values: [albumId],
    };

    const [albumResult, songsResult] = await Promise.all([
      this._pool.query(albumQuery),
      this._pool.query(songQuery),
    ]);

    if (!albumResult.rows.length) {
      throw new NotFoundError("Data album tidak ditemukan");
    }

    return {
      ...albumResult.rows[0],
      songs: songsResult.rows,
    };
  }

  async updateAlbumByIdService(albumId, { name, year }) {
    const query = {
      text: `
        UPDATE t_albums 
        SET name = $1, year = $2
        WHERE id = $3 
        RETURNING id, name, year;
      `,
      values: [name, year, albumId],
    };

    const { rows } = await this._pool.query(query);

    if (!rows.length) {
      return null;
    }

    return rows[0];
  }

  async deleteAlbumByIdService(albumId) {
    const query = {
      text: "DELETE FROM t_albums WHERE id = $1 RETURNING id;",
      values: [albumId],
    };

    const { rows } = await this._pool.query(query);

    if (!rows.length) {
      return null;
    }

    return rows[0].id;
  }
}

module.exports = AlbumsService;
