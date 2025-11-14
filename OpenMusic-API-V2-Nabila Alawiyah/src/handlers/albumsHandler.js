const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class AlbumsHandler {
  constructor(service) {
    this._service = service;
    autoBind(this);
  }

  async addAlbumHandler(request, h) {
    const payload = request.payload;

    const schema = Joi.object({
      name: Joi.string().required(),
      year: Joi.number().required(),
    });

    const { error } = schema.validate(payload);
    if (error) {
      throw new ClientError(`Gagal menambahkan album: ${error.message}`);
    }

    const albumId = await this._service.addAlbumService(payload);

    return h
      .response({
        status: "success",
        message: "Album baru berhasil ditambahkan",
        data: { albumId },
      })
      .code(201);
  }

  async getAllAlbumsHandler() {
    const results = await this._service.getAllAlbumsService();

    return {
      status: "success",
      data: {
        albums: results,
      },
    };
  }

  async getAlbumByIdHandler(request, h) {
    const { album_id } = request.params;
    const album = await this._service.getAlbumByIdService(album_id);

    if (!album) {
      return h
        .response({
          status: "fail",
          message: "Album tidak ditemukan",
        })
        .code(404);
    }

    return {
      status: "success",
      data: { album },
    };
  }

  async updateAlbumByIdHandler(request, h) {
    const { album_id } = request.params;
    const payload = request.payload;

    const schema = Joi.object({
      name: Joi.string().required(),
      year: Joi.number().required(),
    });

    const { error } = schema.validate(payload);
    if (error) {
      throw new ClientError(`Validasi gagal: ${error.message}`);
    }

    const updatedAlbum = await this._service.updateAlbumByIdService(
      album_id,
      payload
    );

    if (!updatedAlbum) {
      return h
        .response({
          status: "fail",
          message: "Perubahan gagal. Album tidak ditemukan",
        })
        .code(404);
    }

    return h
      .response({
        status: "success",
        message: "Album berhasil diperbarui",
        data: { album: updatedAlbum },
      })
      .code(200);
  }

  async deleteAlbumByIdHandler(request, h) {
    const { album_id } = request.params;
    const deleted = await this._service.deleteAlbumByIdService(album_id);

    if (!deleted) {
      return h
        .response({
          status: "fail",
          message: "Album gagal dihapus karena tidak ditemukan",
        })
        .code(404);
    }

    return {
      status: "success",
      message: "Album berhasil dihapus",
    };
  }
}

module.exports = AlbumsHandler;
