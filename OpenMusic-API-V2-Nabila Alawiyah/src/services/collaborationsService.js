const autoBind = require("auto-bind");
const { nanoid } = require("nanoid");
const InvariantError = require("../exceptions/InvariantError");
const AuthorizationError = require("../exceptions/AuthorizationError");
const NotFoundError = require("../exceptions/NotFoundError");

/**
 * Service untuk mengelola kolaborator playlist.
 */
class CollaborationsService {
  constructor(pool) {
    this._pool = pool;
    autoBind(this);
  }

  async addCollaboratorService(ownerId, playlistId, userId) {
    const userCheck = await this._pool.query({
      text: "SELECT id FROM t_users WHERE id = $1",
      values: [userId],
    });
    if (!userCheck.rows.length) throw new NotFoundError("User tidak ditemukan");

    const playlistCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE id = $1",
      values: [playlistId],
    });
    if (!playlistCheck.rows.length) throw new NotFoundError("Playlist tidak ditemukan");

    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2",
      values: [ownerId, playlistId],
    });
    if (!ownerCheck.rows.length) throw new AuthorizationError("Anda tidak dapat mengakses playlist ini");

    const collaboratorCheck = await this._pool.query({
      text: "SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2",
      values: [userId, playlistId],
    });
    if (collaboratorCheck.rows.length) throw new InvariantError("User sudah menjadi kolaborator");

    const result = await this._pool.query({
      text: "INSERT INTO t_playlist_collaborators (id, collaborator_id, playlist_id) VALUES ($1, $2, $3) RETURNING id",
      values: ["collab-" + nanoid(16), userId, playlistId],
    });

    if (!result.rows.length) throw new InvariantError("Kolaborator gagal ditambahkan");
    return result.rows[0].id;
  }

  async deleteCollaboratorService(ownerId, playlistId, userId) {
    const ownerCheck = await this._pool.query({
      text: "SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2",
      values: [ownerId, playlistId],
    });
    if (!ownerCheck.rows.length) throw new AuthorizationError("Anda tidak dapat menghapus kolaborator");

    const result = await this._pool.query({
      text: "DELETE FROM t_playlist_collaborators WHERE playlist_id = $1 AND collaborator_id = $2 RETURNING id",
      values: [playlistId, userId],
    });

    return result.rows.length ? result.rows[0].id : null;
  }
}

module.exports = CollaborationsService;
