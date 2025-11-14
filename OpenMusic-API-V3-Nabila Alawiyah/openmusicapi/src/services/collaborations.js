const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const InvariantError = require("../exceptions/InvariantError");
const AuthorizationError = require("../exceptions/AuthorizationError");
const NotFoundError = require("../exceptions/NotFoundError");

class CollaborationsService {
  constructor(pool) {
    this._pool = pool;

    autoBind(this);
  }

  async addCollaborator(
    ownerIdentifier,
    playlistIdentifier,
    collaboratorIdentifier
  ) {
    const checkUserQuery = {
      text: `SELECT * FROM t_users WHERE id = $1`,
      values: [collaboratorIdentifier],
    };

    const userExists = await this._pool.query(checkUserQuery);

    if (!userExists.rows.length) {
      throw new NotFoundError("Failed to add collaborator. User not found");
    }

    const checkPlaylistQuery = {
      text: `SELECT id FROM t_playlists WHERE id = $1`,
      values: [playlistIdentifier],
    };

    const playlistExists = await this._pool.query(checkPlaylistQuery);

    if (!playlistExists.rows.length) {
      throw new NotFoundError("Failed to add collaborator. Playlist not found");
    }

    const checkOwnerQuery = {
      text: `SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const ownerExists = await this._pool.query(checkOwnerQuery);

    if (!ownerExists.rows.length) {
      throw new AuthorizationError(
        "Failed to add collaborator, you cannot access this playlist"
      );
    }

    const checkCollaboratorQuery = {
      text: `SELECT id FROM t_playlist_collaborators WHERE collaborator_id = $1 AND playlist_id = $2`,
      values: [collaboratorIdentifier, playlistIdentifier],
    };

    const collaboratorExists = await this._pool.query(checkCollaboratorQuery);

    if (collaboratorExists.rows.length) {
      throw new InvariantError(
        "Failed to add collaborator, user already added"
      );
    }

    const insertCollaboratorQuery = {
      text: `
              INSERT INTO t_playlist_collaborators (id, collaborator_id, playlist_id)
              VALUES ($1, $2, $3)
              RETURNING id
            `,
      values: [
        "collab-" + nanoid(16),
        collaboratorIdentifier,
        playlistIdentifier,
      ],
    };

    const insertResult = await this._pool.query(insertCollaboratorQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add collaborator");
    }

    return insertResult.rows[0].id;
  }

  async removeCollaborator(
    ownerIdentifier,
    playlistIdentifier,
    collaboratorIdentifier
  ) {
    const checkOwnerQuery = {
      text: `SELECT id FROM t_playlists WHERE owner_id = $1 AND id = $2`,
      values: [ownerIdentifier, playlistIdentifier],
    };

    const ownerExists = await this._pool.query(checkOwnerQuery);

    if (!ownerExists.rows.length) {
      throw new AuthorizationError(
        "Failed to remove collaborator, you cannot access this playlist"
      );
    }

    const deleteCollaboratorQuery = {
      text: "DELETE FROM t_playlist_collaborators WHERE playlist_id = $1 AND collaborator_id = $2 RETURNING id",
      values: [playlistIdentifier, collaboratorIdentifier],
    };

    const deleteResult = await this._pool.query(deleteCollaboratorQuery);

    if (!deleteResult.rows.length) {
      return null;
    }

    return deleteResult.rows[0].id;
  }
}

module.exports = CollaborationsService;
