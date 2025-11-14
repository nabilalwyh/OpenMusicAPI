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

    const schema = Joi.object({
      name: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const playlistId = await this._service.addPlaylistService(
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

    const schema = Joi.object({
      songId: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const playlistSongId = await this._service.addSongToPlaylistService(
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
    const playlists = await this._service.getAllPlaylistsByOwnerIdService(
      userId
    );

    return {
      status: "success",
      data: { playlists },
    };
  }

  async getAllSongsByPlaylistIdHandler(request) {
    const { userId: ownerId } = request.auth.credentials;
    const { id: playlistId } = request.params;

    const playlist = await this._service.getAllSongsByPlaylistIdService(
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

    const schema = Joi.object({
      songId: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const deletedSongId = await this._service.deleteSongFromPlaylistService(
      ownerId,
      username,
      playlistId,
      songId
    );

    if (!deletedSongId) {
      const response = h.response({
        status: "fail",
        message: "Lagu gagal dihapus. Lagu tidak ditemukan di playlist",
      });

      response.code(404);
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

    const deletedPlaylistId = await this._service.deletePlaylistByIdService(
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
}

module.exports = PlaylistsHandler;
