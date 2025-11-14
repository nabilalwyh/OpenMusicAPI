const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class SongsHandler {
  constructor(service) {
    this._service = service;
    autoBind(this);
  }

  async addSongHandler(request, h) {
    const payload = request.payload;

    const schema = Joi.object({
      title: Joi.string().required(),
      year: Joi.number().required(),
      genre: Joi.string().required(),
      performer: Joi.string().required(),
      duration: Joi.number().required(),
      albumId: Joi.string().allow(null, ""),
    });

    const { error } = schema.validate(payload);
    if (error) {
      throw new ClientError(`Gagal menambahkan lagu: ${error.message}`);
    }

    const songId = await this._service.addSongService(payload);

    return h
      .response({
        status: "success",
        message: "Lagu baru berhasil ditambahkan",
        data: { songId },
      })
      .code(201);
  }

  async getAllSongsHandler(request) {
    const query = request.query;
    const title = query.title ? query.title.toLowerCase() : "";
    const performer = query.performer ? query.performer.toLowerCase() : "";

    const result = await this._service.getAllSongsService(title, performer);

    return {
      status: "success",
      data: {
        songs: result,
      },
    };
  }

  async getSongByIdHandler(request, h) {
    const { song_id } = request.params;
    const song = await this._service.getSongByIdService(song_id);

    if (!song) {
      return h
        .response({
          status: "fail",
          message: "Lagu tidak ditemukan",
        })
        .code(404);
    }

    return {
      status: "success",
      data: { song },
    };
  }

  async updateSongByIdHandler(request, h) {
    const { song_id } = request.params;
    const payload = request.payload;

    const schema = Joi.object({
      title: Joi.string().required(),
      year: Joi.number().required(),
      genre: Joi.string().required(),
      performer: Joi.string().required(),
      duration: Joi.number().required(),
      albumId: Joi.string().allow(null, ""),
    });

    const { error } = schema.validate(payload);
    if (error) {
      throw new ClientError(`Validasi gagal: ${error.message}`);
    }

    const updatedData = await this._service.updateSongByIdService(
      song_id,
      payload
    );

    if (!updatedData) {
      return h
        .response({
          status: "fail",
          message: "Lagu tidak dapat diperbarui karena tidak ditemukan",
        })
        .code(404);
    }

    return h
      .response({
        status: "success",
        message: "Lagu berhasil diperbarui",
        data: { song: updatedData },
      })
      .code(200);
  }

  async deleteSongByIdHandler(request, h) {
    const { song_id } = request.params;
    const deleted = await this._service.deleteSongByIdService(song_id);

    if (!deleted) {
      return h
        .response({
          status: "fail",
          message: "Lagu gagal dihapus karena tidak ditemukan",
        })
        .code(404);
    }

    return {
      status: "success",
      message: "Lagu berhasil dihapus",
    };
  }
}

module.exports = SongsHandler;
