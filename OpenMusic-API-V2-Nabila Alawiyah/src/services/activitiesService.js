const autoBind = require("auto-bind");
const { nanoid } = require("nanoid");
const AuthorizationError = require("../exceptions/AuthorizationError");
const NotFoundError = require("../exceptions/NotFoundError");

/**
 * Service untuk mengelola aktivitas pada playlist.
 */
class ActivitiesService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  /**
   * Mengambil daftar aktivitas berdasarkan playlist ID.
   * @param {string} ownerId - ID pemilik playlist.
   * @param {string} playlistId - ID playlist.
   * @returns {Promise<Array>} - Daftar aktivitas playlist.
   */
  async getActivitiesByPlaylistIdService(ownerId, playlistId) {
    const queryPlaylist = {
      text: "SELECT id FROM t_playlists WHERE id = $1",
      values: [playlistId],
    };

    const playlistCheck = await this._pool.query(queryPlaylist);
    if (!playlistCheck.rows.length) {
      throw new NotFoundError("Tidak dapat mengakses aktivitas, playlist tidak ditemukan");
    }

    const queryOwner = {
      text: "SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2",
      values: [ownerId, playlistId],
    };

    const ownerCheck = await this._pool.query(queryOwner);
    if (!ownerCheck.rows.length) {
      throw new AuthorizationError("Tidak dapat mengakses aktivitas");
    }

    const queryActivities = {
      text: "SELECT username, title, action, time FROM t_playlist_activities WHERE playlist_id = $1",
      values: [playlistId],
    };

    const result = await this._pool.query(queryActivities);
    return result.rows;
  }
}

module.exports = ActivitiesService;
