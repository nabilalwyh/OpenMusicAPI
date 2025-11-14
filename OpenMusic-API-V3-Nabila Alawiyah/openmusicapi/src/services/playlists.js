const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const NotFoundError = require("../exceptions/NotFoundError");
const InvariantError = require("../exceptions/InvariantError");
const AuthorizationError = require("../exceptions/AuthorizationError");
const ProducerService = require("./rabbitmq/producer");

class PlaylistsService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async createPlaylist(creatorId, playlistTitle, creatorUsername) {
    const playlistIdentifier = "playlist-" + nanoid(16);

    const insertPlaylistQuery = {
      text: `
            INSERT INTO t_playlists (id, name, username, owner_id)
            VALUES ($1, $2, $3, $4)
            RETURNING id
          `,
      values: [playlistIdentifier, playlistTitle, creatorUsername, creatorId],
    };

    const playlistResult = await this._pool.query(insertPlaylistQuery);

    const insertOwnerQuery = {
      text: `
            INSERT INTO t_playlist_collaborators (id, playlist_id, collaborator_id) VALUES ($1, $2, $3) RETURNING id
            `,
      values: ["collab-" + nanoid(16), playlistIdentifier, creatorId],
    };

    const ownerResult = await this._pool.query(insertOwnerQuery);

    if (!playlistResult.rows.length && !ownerResult.rows.length) {
      throw new InvariantError("Failed to add playlist");
    }

    return playlistResult.rows[0].id;
  }

  async addSongToPlaylist(
    ownerIdentifier,
    playlistIdentifier,
    songIdentifier,
    userUsername
  ) {
    const checkAccessQuery = {
      text: `SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const accessResult = await this._pool.query(checkAccessQuery);

    if (!accessResult.rows.length) {
      throw new AuthorizationError(
        "Failed to add song to playlist, you do not have access to this playlist"
      );
    }

    const checkSongQuery = {
      text: `SELECT * FROM t_songs WHERE id = $1`,
      values: [songIdentifier],
    };

    const songResult = await this._pool.query(checkSongQuery);

    if (!songResult.rows.length) {
      throw new NotFoundError("Failed to add song to playlist. Song not found");
    }

    const playlistSongId = "playlistsong-" + nanoid(16);

    const insertQuery = {
      text: `
            INSERT INTO t_playlist_songs (id, playlist_id, song_id) VALUES ($1, $2, $3) RETURNING id
          `,
      values: [playlistSongId, playlistIdentifier, songIdentifier],
    };

    const insertResult = await this._pool.query(insertQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add song to playlist");
    } else {
      await this.logActivity(
        ownerIdentifier,
        userUsername,
        playlistIdentifier,
        songIdentifier,
        "add"
      );
    }

    return insertResult.rows[0].id;
  }

  async getAllPlaylistsByOwnerId(ownerIdentifier) {
    const selectQuery = {
      text: `
        SELECT 
          p.id AS id,
          p.name AS name,
          p.username AS username
        FROM t_playlist_collaborators pc
        INNER JOIN t_playlists p ON p.id = pc.playlist_id
        WHERE pc.collaborator_id = $1
        `,
      values: [ownerIdentifier],
    };
    const selectResult = await this._pool.query(selectQuery);
    return selectResult.rows;
  }

  async getAllSongsByPlaylistId(ownerIdentifier, playlistIdentifier) {
    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistExists = await this._pool.query(checkPlaylistQuery);

    if (!playlistExists.rows.length) {
      throw new NotFoundError("Playlist not found");
    }

    const checkAccessQuery = {
      text: `SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const accessResult = await this._pool.query(checkAccessQuery);

    if (!accessResult.rows.length) {
      throw new AuthorizationError("You do not have access to this playlist");
    }

    const selectPlaylistQuery = {
      text: `
          SELECT 
            p.id AS id,
            p.name AS name,
            p.username AS username
          FROM t_playlist_collaborators pc
          INNER JOIN t_playlists p ON p.id = pc.playlist_id
          WHERE pc.collaborator_id = $1 AND pc.playlist_id = $2
        `,
      values: [ownerIdentifier, playlistIdentifier],
    };
    const playlistResult = await this._pool.query(selectPlaylistQuery);

    if (!playlistResult.rows.length) {
      throw new NotFoundError("Playlist not found");
    }

    const selectSongsQuery = {
      text: `
        SELECT 
          s.id AS id,
          s.title AS title,
          s.performer AS performer
        FROM t_playlist_songs ps
        INNER JOIN t_songs s ON s.id = ps.song_id
        WHERE ps.playlist_id = $1`,
      values: [playlistIdentifier],
    };

    const songsResult = await this._pool.query(selectSongsQuery);

    return { ...playlistResult.rows[0], songs: songsResult.rows };
  }

  async deleteSongFromPlaylist(
    ownerIdentifier,
    userUsername,
    playlistIdentifier,
    songIdentifier
  ) {
    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistExists = await this._pool.query(checkPlaylistQuery);

    if (!playlistExists.rows.length) {
      throw new NotFoundError("Playlist not found");
    }

    const checkAccessQuery = {
      text: `SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const accessResult = await this._pool.query(checkAccessQuery);

    if (!accessResult.rows.length) {
      throw new AuthorizationError("You do not have access to this playlist");
    }

    const deleteQuery = {
      text: "DELETE FROM t_playlist_songs WHERE playlist_id = $1 AND song_id = $2 RETURNING id",
      values: [playlistIdentifier, songIdentifier],
    };

    const deleteResult = await this._pool.query(deleteQuery);

    if (!deleteResult.rows.length) {
      return null;
    } else {
      await this.logActivity(
        ownerIdentifier,
        userUsername,
        playlistIdentifier,
        songIdentifier,
        "delete"
      );
    }

    return deleteResult.rows[0].id;
  }

  async deletePlaylistById(ownerIdentifier, playlistIdentifier) {
    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistExists = await this._pool.query(checkPlaylistQuery);

    if (!playlistExists.rows.length) {
      throw new NotFoundError("Playlist not found");
    }

    const checkOwnerQuery = {
      text: `SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const ownerResult = await this._pool.query(checkOwnerQuery);

    if (!ownerResult.rows.length) {
      throw new AuthorizationError("You do not have access to this playlist");
    }

    const deleteQuery = {
      text: "DELETE FROM t_playlists WHERE id = $1 RETURNING id",
      values: [playlistIdentifier],
    };

    const deleteResult = await this._pool.query(deleteQuery);

    if (!deleteResult.rows.length) {
      return null;
    }

    return deleteResult.rows[0].id;
  }

  async logActivity(
    userIdentifier,
    userUsername,
    playlistIdentifier,
    songIdentifier,
    activityType
  ) {
    const timestamp = new Date().toISOString();

    const getSongTitleQuery = {
      text: `
          SELECT title FROM t_songs WHERE id = $1
        `,
      values: [songIdentifier],
    };

    const songTitleResult = await this._pool.query(getSongTitleQuery);

    const insertActivityQuery = {
      text: `
        INSERT INTO t_playlist_activities (id, user_id, username, playlist_id, song_id, title, action, time)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
        `,
      values: [
        "act-" + nanoid(16),
        userIdentifier,
        userUsername,
        playlistIdentifier,
        songIdentifier,
        songTitleResult.rows[0].title,
        activityType,
        timestamp,
      ],
    };

    const insertResult = await this._pool.query(insertActivityQuery);

    return insertResult.rows[0].id;
  }

  async exportPlaylist(playlistIdentifier, ownerIdentifier, recipientEmail) {
    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistResult = await this._pool.query(checkPlaylistQuery);

    if (!playlistResult.rows.length) {
      throw new NotFoundError("Playlist not found");
    }

    const checkOwnerQuery = {
      text: `SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const ownerResult = await this._pool.query(checkOwnerQuery);
    if (!ownerResult.rows.length) {
      throw new AuthorizationError("You do not have access to this playlist");
    }

    const payload = JSON.stringify({
      playlistId: playlistIdentifier,
      targetEmail: recipientEmail,
    });

    await ProducerService.sendMessage("export:playlist", payload);
  }
}

module.exports = PlaylistsService;
