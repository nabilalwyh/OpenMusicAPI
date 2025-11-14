const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class PlaylistsHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async addPlaylistHandler(request, h) {
    const { name } = request.payload;
    const { userId: ownerId, username } = request.auth.credentials;

    const validationSchema = Joi.object({
      name: Joi.string().required(),
    });

    const validation = validationSchema.validate({
      name,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const playlistId = await this._service.createPlaylist(
      ownerId,
      name,
      username
    );

    const response = h.response({
      status: "success",
      message: "Playlist berhasil ditambahkan",
      data: {
        playlistId,
      },
    });

    response.code(201);
    return response;
  }

  async addSongToPlaylistHandler(request, h) {
    const { userId: ownerId, username } = request.auth.credentials;
    const { id: playlistId } = request.params;
    const { songId } = request.payload;

    const validationSchema = Joi.object({
      songId: Joi.string().required(),
    });

    const validation = validationSchema.validate({
      songId,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const playlistSongId = await this._service.addSongToPlaylist(
      ownerId,
      playlistId,
      songId,
      username
    );

    const response = h.response({
      status: "success",
      message: "Lagu berhasil ditambahkan ke playlist",
      data: {
        playlistSongId,
      },
    });

    response.code(201);
    return response;
  }

  async getAllPlaylistsByOwnerIdHandler(request) {
    const { userId } = request.auth.credentials;
    const playlists = await this._service.getAllPlaylistsByOwnerId(userId);

    return {
      status: "success",
      data: { playlists },
    };
  }

  async getAllSongsByPlaylistIdHandler(request, h) {
    const { userId: ownerId } = request.auth.credentials;
    const { id: playlistId } = request.params;

    const playlist = await this._service.getAllSongsByPlaylistId(
      ownerId,
      playlistId
    );

    return {
      status: "success",
      data: {
        playlist,
      },
    };
  }

  async deleteSongFromPlaylistHandler(request, h) {
    const { userId: ownerId, username } = request.auth.credentials;
    const { id: playlistId } = request.params;
    const { songId } = request.payload;

    const deletedSongId = await this._service.deleteSongFromPlaylist(
      ownerId,
      username,
      playlistId,
      songId
    );

    if (!deletedSongId) {
      const response = h.response({
        status: "fail",
        message: "Lagu gagal dihapus. Lagu tidak ditemukan",
      });

      response.code(400);
      return response;
    }

    return {
      status: "success",
      message: "Lagu berhasil dihapus dari playlist",
    };
  }

  async deletePlaylistByIdHandler(request, h) {
    const { userId: ownerId } = request.auth.credentials;
    const { id: playlistId } = request.params;

    const deletedPlaylistId = await this._service.deletePlaylistById(
      ownerId,
      playlistId
    );

    if (!deletedPlaylistId) {
      const response = h.response({
        status: "fail",
        message: "Playlist gagal dihapus. Playlist tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Playlist berhasil dihapus",
    };
  }

  async exportPlaylistsHandler(request, h) {
    const { id: playlistId } = request.params;
    const { userId: ownerId } = request.auth.credentials;

    const validationSchema = Joi.object({
      targetEmail: Joi.string().email({ tlds: true }).required(),
    });

    const validation = validationSchema.validate(request.payload);

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    await this._service.exportPlaylist(
      playlistId,
      ownerId,
      request.payload.targetEmail
    );

    const response = h.response({
      status: "success",
      message: "Permintaan Anda dalam antrean",
    });
    response.code(201);
    return response;
  }
}

module.exports = PlaylistsHandler;
