const autoBind = require("auto-bind");
const { nanoid } = require("nanoid");
const NotFoundError = require("../exceptions/NotFoundError");
const InvariantError = require("../exceptions/InvariantError");
const AuthorizationError = require("../exceptions/AuthorizationError");

/**
 * Service untuk mengelola playlist dan lagu di dalamnya.
 */
class PlaylistsService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async addPlaylistService(ownerId, name, username) {
    const playlistId = "playlist-" + nanoid(16);

    const resultPlaylist = await this._pool.query({
      text: "INSERT INTO t_playlists (id, name, username, owner_id) VALUES ($1, $2, $3, $4) RETURNING id",
      values: [playlistId, name, username, ownerId],
    });

    const resultOwner = await this._pool.query({
      text: "INSERT INTO t_playlist_collaborators (id, playlist_id, collaborator_id) VALUES ($1, $2, $3) RETURNING id",
      values: ["collab-" + nanoid(16), playlistId, ownerId],
    });

    if (!resultPlaylist.rows.length || !resultOwner.rows.length) {
      throw new InvariantError("Playlist gagal ditambahkan");
    }

    return resultPlaylist.rows[0].id;
  }

  async addSongToPlaylistService(ownerId, playlistId, songId, username) {
    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2",
      values: [ownerId, playlistId],
    });

    if (!ownerCheck.rows.length) {
      throw new AuthorizationError("Anda tidak punya akses ke playlist ini");
    }

    const songCheck = await this._pool.query({
      text: "SELECT * FROM t_songs WHERE id = $1",
      values: [songId],
    });

    if (!songCheck.rows.length) {
      throw new NotFoundError("Lagu tidak ditemukan");
    }

    const result = await this._pool.query({
      text: "INSERT INTO t_playlist_songs (id, playlist_id, song_id) VALUES ($1, $2, $3) RETURNING id",
      values: ["playlistsong-" + nanoid(16), playlistId, songId],
    });

    if (!result.rows.length) throw new InvariantError("Gagal menambahkan lagu ke playlist");

    await this.addActivityService(ownerId, username, playlistId, songId, "add");
    return result.rows[0].id;
  }

  async getAllPlaylistsByOwnerIdService(ownerId) {
    const result = await this._pool.query({
      text: `SELECT p.id, p.name, p.username
             FROM t_playlist_collaborators pc
             INNER JOIN t_playlists p ON p.id = pc.playlist_id
             WHERE pc.collaborator_id = $1`,
      values: [ownerId],
    });

    return result.rows;
  }

  async getAllSongsByPlaylistIdService(ownerId, playlistId) {
    const playlistCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE id = $1",
      values: [playlistId],
    });
    if (!playlistCheck.rows.length) throw new NotFoundError("Playlist tidak ditemukan");

    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2",
      values: [ownerId, playlistId],
    });
    if (!ownerCheck.rows.length) throw new AuthorizationError("Anda tidak punya akses ke playlist ini");

    const playlistResult = await this._pool.query({
      text: `SELECT p.id, p.name, p.username
             FROM t_playlist_collaborators pc
             INNER JOIN t_playlists p ON p.id = pc.playlist_id
             WHERE pc.collaborator_id = $1 AND pc.playlist_id = $2`,
      values: [ownerId, playlistId],
    });

    const songsResult = await this._pool.query({
      text: `SELECT s.id, s.title, s.performer
             FROM t_playlist_songs ps
             INNER JOIN t_songs s ON s.id = ps.song_id
             WHERE ps.playlist_id = $1`,
      values: [playlistId],
    });

    return { ...playlistResult.rows[0], songs: songsResult.rows };
  }

  async deleteSongFromPlaylistService(ownerId, username, playlistId, songId) {
    const playlistCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE id = $1",
      values: [playlistId],
    });
    if (!playlistCheck.rows.length) throw new NotFoundError("Playlist tidak ditemukan");

    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2",
      values: [ownerId, playlistId],
    });
    if (!ownerCheck.rows.length) throw new AuthorizationError("Anda tidak punya akses ke playlist ini");

    const result = await this._pool.query({
      text: "DELETE FROM t_playlist_songs WHERE playlist_id = $1 AND song_id = $2 RETURNING id",
      values: [playlistId, songId],
    });

    if (!result.rows.length) return null;

    await this.addActivityService(ownerId, username, playlistId, songId, "delete");
    return result.rows[0].id;
  }

  async deletePlaylistByIdService(ownerId, playlistId) {
    const playlistCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE id = $1",
      values: [playlistId],
    });
    if (!playlistCheck.rows.length) throw new NotFoundError("Playlist tidak ditemukan");

    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2",
      values: [ownerId, playlistId],
    });
    if (!ownerCheck.rows.length) throw new AuthorizationError("Anda tidak punya akses ke playlist ini");

    const result = await this._pool.query({
      text: "DELETE FROM t_playlists WHERE id = $1 RETURNING id",
      values: [playlistId],
    });

    return result.rows.length ? result.rows[0].id : null;
  }

  async addActivityService(userId, username, playlistId, songId, action) {
    const time = new Date().toISOString();

    const songTitle = await this._pool.query({
      text: "SELECT title FROM t_songs WHERE id = $1",
      values: [songId],
    });

    const result = await this._pool.query({
      text: `INSERT INTO t_playlist_activities (id, user_id, username, playlist_id, song_id, title, action, time)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id`,
      values: [
        "act-" + nanoid(16),
        userId,
        username,
        playlistId,
        songId,
        songTitle.rows[0].title,
        action,
        time,
      ],
    });

    return result.rows[0].id;
  }
}

module.exports = PlaylistsService;
