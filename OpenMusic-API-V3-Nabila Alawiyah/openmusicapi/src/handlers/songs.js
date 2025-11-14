const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class SongsHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async addSongHandler(request, h) {
    const { title, year, genre, performer, duration, albumId } =
      request.payload;

    const schema = Joi.object({
      title: Joi.string().required(),
      year: Joi.number().required(),
      genre: Joi.string().required(),
      performer: Joi.string().required(),
      duration: Joi.number().required(),
      albumId: Joi.string().optional(),
    });

    const validationResult = schema.validate({
      title,
      year,
      genre,
      performer,
      duration,
      albumId,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }
    const songId = await this._service.createSong({
      trackTitle: title,
      releaseYear: year,
      musicGenre: genre,
      artist: performer,
      trackDuration: duration,
      albumIdentifier: albumId,
    });

    const response = h.response({
      status: "success",
      message: "Lagu berhasil ditambahkan",
      data: {
        songId,
      },
    });

    response.code(201);
    return response;
  }

  async getAllSongsHandler(request) {
    let { title, performer } = request.query;

    if (title) title = title.toLowerCase();
    if (performer) performer = performer.toLowerCase();

    const songs = await this._service.retrieveAllSongs(title, performer);

    return {
      status: "success",
      data: {
        songs,
      },
    };
  }

  async getSongByIdHandler(request) {
    const { song_id } = request.params;
    const song = await this._service.retrieveSongById(song_id);

    return {
      status: "success",
      data: { song },
    };
  }

  async updateSongByIdHandler(request, h) {
    const { song_id } = request.params;
    const { title, year, genre, performer, duration, albumId } =
      request.payload;

    const schema = Joi.object({
      title: Joi.string().required(),
      year: Joi.number().required(),
      genre: Joi.string().required(),
      performer: Joi.string().required(),
      duration: Joi.number().required(),
      albumId: Joi.string().optional(),
    });

    const validationResult = schema.validate({
      title,
      year,
      genre,
      performer,
      duration,
      albumId,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const updatedSong = await this._service.modifySongById(song_id, {
      trackTitle: title,
      releaseYear: year,
      musicGenre: genre,
      artist: performer,
      trackDuration: duration,
      albumIdentifier: albumId,
    });

    let response = h.response({
      status: "success",
      message: "Lagu berhasil diperbarui",
      data: {
        song: { ...updatedSong },
      },
    });

    if (!updatedSong) {
      response = h.response({
        status: "fail",
        message: "Lagu gagal dirubah. Lagu tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    response.code(200);
    return response;
  }

  async deleteSongByIdHandler(request, h) {
    const { song_id } = request.params;
    const songId = await this._service.removeSongById(song_id);

    if (!songId) {
      const response = h.response({
        status: "fail",
        message: "Lagu gagal dihapus. Lagu tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Lagu berhasil dihapus",
    };
  }
}

module.exports = SongsHandler;
