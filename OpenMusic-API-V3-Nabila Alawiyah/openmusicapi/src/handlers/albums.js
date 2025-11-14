const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class AlbumsHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async createAlbumHandler(request, h) {
    const { name, year } = request.payload;

    const validationSchema = Joi.object({
      name: Joi.string().required(),
      year: Joi.number().required(),
    });

    const validation = validationSchema.validate({
      name,
      year,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const albumIdentifier = await this._service.createAlbum({
      title: name,
      releaseYear: year,
    });

    const response = h.response({
      status: "success",
      message: "Album berhasil ditambahkan",
      data: {
        albumId: albumIdentifier,
      },
    });

    response.code(201);
    return response;
  }

  async getAllAlbumsHandler() {
    const albums = await this._service.retrieveAllAlbums();

    return {
      status: "success",
      data: {
        albums,
      },
    };
  }

  async getAlbumByIdHandler(request) {
    const { album_id } = request.params;
    const album = await this._service.retrieveAlbumById(album_id);

    return {
      status: "success",
      data: { album },
    };
  }

  async updateAlbumByIdHandler(request, h) {
    const { album_id } = request.params;
    const { name, year } = request.payload;

    const validationSchema = Joi.object({
      name: Joi.string().required(),
      year: Joi.number().required(),
    });

    const validation = validationSchema.validate({
      name,
      year,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const updatedAlbum = await this._service.modifyAlbumById(album_id, {
      title: name,
      releaseYear: year,
    });

    if (!updatedAlbum) {
      const response = h.response({
        status: "fail",
        message: "Album gagal diperbarui. Album tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Album berhasil diperbarui",
      data: {
        album: { ...updatedAlbum },
      },
    };
  }

  async deleteAlbumByIdHandler(request, h) {
    const { album_id } = request.params;
    const albumIdentifier = await this._service.removeAlbumById(album_id);

    if (!albumIdentifier) {
      const response = h.response({
        status: "fail",
        message: "Album gagal dihapus. Album tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Album berhasil dihapus",
    };
  }

  async addAlbumLikesHandler(request, h) {
    const { album_id: albumIdentifier } = request.params;
    const { userId } = request.auth.credentials;

    await this._service.addLikeToAlbum(userId, albumIdentifier);

    const response = h.response({
      status: "success",
      message: "Menyukai album",
    });

    response.code(201);
    return response;
  }

  async getAlbumLikesHandler(request, h) {
    const { album_id: albumIdentifier } = request.params;
    const { likes, source } = await this._service.getAlbumLikes(
      albumIdentifier
    );

    const response = h.response({
      status: "success",
      data: {
        likes: Number(likes),
      },
    });

    response.header("X-Data-Source", source);

    return response;
  }

  async deleteAlbumLikesHandler(request, h) {
    const { album_id: albumIdentifier } = request.params;
    const { userId } = request.auth.credentials;

    const likesIdentifier = await this._service.removeLikeFromAlbum(
      userId,
      albumIdentifier
    );

    if (!likesIdentifier) {
      const response = h.response({
        status: "fail",
        message: "Likes gagal dihapus",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Likes berhasil dihapus",
    };
  }

  async uploadAlbumCoverHandler(request, h) {
    const { cover } = request.payload;
    const { album_id: albumIdentifier } = request.params;

    const contentType = cover.hapi.headers["content-type"];

    console.log("MIME Type file yang diterima:", contentType);

    const validationSchema = Joi.object({
      "content-type": Joi.string()
        .valid(
          "image/apng",
          "image/avif",
          "image/gif",
          "image/jpeg",
          "image/jpg",
          "image/png",
          "image/webp"
        )
        .required(),
    }).unknown();

    const validation = validationSchema.validate(cover.hapi.headers);

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    await this._service.uploadAlbumCover(albumIdentifier, cover, cover.hapi);

    const response = h.response({
      status: "success",
      message: "Sampul berhasil diunggah",
    });

    response.code(201);
    return response;
  }
}

module.exports = AlbumsHandler;
