const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const InvariantError = require("../exceptions/InvariantError");
const NotFoundError = require("../exceptions/NotFoundError");

class SongsService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async createSong({
    trackTitle,
    releaseYear,
    musicGenre,
    artist,
    trackDuration,
    albumIdentifier,
  }) {
    const songIdentifier = "song-" + nanoid(16);

    const insertQuery = {
      text: `
          INSERT INTO t_songs (id, title, year, genre, performer, duration, album_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id
        `,
      values: [
        songIdentifier,
        trackTitle,
        releaseYear,
        musicGenre,
        artist,
        trackDuration,
        albumIdentifier,
      ],
    };

    const insertResult = await this._pool.query(insertQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add song");
    }

    return insertResult.rows[0].id;
  }

  async retrieveAllSongs(trackTitle, artist) {
    let selectQuery = {
      text: "SELECT id, title, performer FROM t_songs",
      values: [],
    };

    if (trackTitle && artist) {
      selectQuery.text += " WHERE title ILIKE $1 AND performer ILIKE $2";
      selectQuery.values = [`%${trackTitle}%`, `%${artist}%`];
    } else if (trackTitle) {
      selectQuery.text += " WHERE title ILIKE $1";
      selectQuery.values = [`%${trackTitle}%`];
    } else if (artist) {
      selectQuery.text += " WHERE performer ILIKE $1";
      selectQuery.values = [`%${artist}%`];
    }

    const selectResult = await this._pool.query(selectQuery);
    return selectResult.rows;
  }

  async retrieveSongById(songIdentifier) {
    const selectQuery = {
      text: "SELECT * FROM t_songs WHERE id = $1",
      values: [songIdentifier],
    };

    const selectResult = await this._pool.query(selectQuery);

    if (!selectResult.rows.length) {
      throw new NotFoundError("Song not found");
    }

    return selectResult.rows[0];
  }

  async modifySongById(
    songIdentifier,
    {
      trackTitle,
      releaseYear,
      musicGenre,
      artist,
      trackDuration,
      albumIdentifier,
    }
  ) {
    const updateQuery = {
      text: `
          UPDATE t_songs SET title = $1, year = $2, genre = $3, performer = $4, duration = $5, album_id = $6
          WHERE id = $7 RETURNING id, title, year, genre, performer, duration, album_id
        `,
      values: [
        trackTitle,
        releaseYear,
        musicGenre,
        artist,
        trackDuration,
        albumIdentifier,
        songIdentifier,
      ],
    };

    const updateResult = await this._pool.query(updateQuery);

    if (!updateResult.rows.length) {
      return null;
    }

    return updateResult.rows[0];
  }

  async removeSongById(songIdentifier) {
    const deleteQuery = {
      text: "DELETE FROM t_songs WHERE id = $1 RETURNING id",
      values: [songIdentifier],
    };

    const deleteResult = await this._pool.query(deleteQuery);

    if (!deleteResult.rows.length) {
      return null;
    }

    return deleteResult.rows[0].id;
  }
}

module.exports = SongsService;
