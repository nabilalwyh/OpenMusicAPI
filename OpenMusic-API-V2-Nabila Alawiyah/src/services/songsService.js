const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const InvariantError = require("../exceptions/InvariantError");
const NotFoundError = require("../exceptions/NotFoundError");

class SongsService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async addSongService({ title, year, genre, performer, duration, albumId }) {
    const songId = "song-" + nanoid(16);

    const query = {
      text: `
        INSERT INTO t_songs (id, title, year, genre, performer, duration, album_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `,
      values: [songId, title, year, genre, performer, duration, albumId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError("Lagu gagal ditambahkan");
    }

    return result.rows[0].id;
  }

  async getAllSongsService(title, performer) {
    let query = {
      text: "SELECT id, title, performer FROM t_songs",
      values: [],
    };

    if (title && performer) {
      query.text += " WHERE title ILIKE $1 AND performer ILIKE $2";
      query.values = [`%${title}%`, `%${performer}%`];
    } else if (title) {
      query.text += " WHERE title ILIKE $1";
      query.values = [`%${title}%`];
    } else if (performer) {
      query.text += " WHERE performer ILIKE $1";
      query.values = [`%${performer}%`];
    }

    const result = await this._pool.query(query);
    return result.rows;
  }

  async getSongByIdService(song_id) {
    const query = {
      text: "SELECT * FROM t_songs WHERE id = $1",
      values: [song_id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError("Lagu tidak ditemukan");
    }

    return result.rows[0];
  }

  async updateSongByIdService(
    songId,
    { title, year, genre, performer, duration, albumId }
  ) {
    const query = {
      text: `
        UPDATE t_songs
        SET title = $1, year = $2, genre = $3, performer = $4, duration = $5, album_id = $6
        WHERE id = $7
        RETURNING id, title, year, genre, performer, duration, album_id
      `,
      values: [title, year, genre, performer, duration, albumId, songId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError("Gagal memperbarui lagu. ID tidak ditemukan");
    }

    return result.rows[0];
  }

  async deleteSongByIdService(song_id) {
    const query = {
      text: "DELETE FROM t_songs WHERE id = $1 RETURNING id",
      values: [song_id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError("Gagal menghapus lagu. ID tidak ditemukan");
    }

    return result.rows[0].id;
  }
}

module.exports = SongsService;
