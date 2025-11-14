const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const AuthorizationError = require("../exceptions/AuthorizationError");
const NotFoundError = require("../exceptions/NotFoundError");

class ActivitiesService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async getActivitiesByPlaylistId(ownerIdentifier, playlistIdentifier) {
    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistExists = await this._pool.query(checkPlaylistQuery);

    if (!playlistExists.rows.length) {
      throw new NotFoundError("Cannot access activities, playlist not found");
    }

    const checkOwnerQuery = {
      text: `SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const ownerExists = await this._pool.query(checkOwnerQuery);

    if (!ownerExists.rows.length) {
      throw new AuthorizationError("Cannot access activities");
    }

    const selectActivitiesQuery = {
      text: "SELECT username, title, action, time FROM t_playlist_activities WHERE playlist_id = $1",
      values: [playlistIdentifier],
    };

    const activitiesResult = await this._pool.query(selectActivitiesQuery);

    return activitiesResult.rows;
  }
}

module.exports = ActivitiesService;
