const { nanoid } = require("nanoid");
const autoBind = require("auto-bind");
const fs = require("fs");
const path = require("path");
const NotFoundError = require("../exceptions/NotFoundError");
const InvariantError = require("../exceptions/InvariantError");
const ClientError = require("../exceptions/ClientError");

class AlbumsService {
  constructor(pool, caches, coverFolder) {
    this._pool = pool;
    this._caches = caches;
    this._likesPrefix = "likes:";
    this._coverFolder = coverFolder;

    if (!fs.existsSync(coverFolder)) {
      fs.mkdirSync(coverFolder, { recursive: true });
    }

    autoBind(this);
  }

  async createAlbum({ title, releaseYear }) {
    const albumIdentifier = "album-" + nanoid(16);

    const insertQuery = {
      text: `
        INSERT INTO t_albums (id, name, year)
        VALUES ($1, $2, $3)
        RETURNING id
      `,
      values: [albumIdentifier, title, releaseYear],
    };

    const insertResult = await this._pool.query(insertQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add album");
    }

    return insertResult.rows[0].id;
  }

  async retrieveAllAlbums() {
    const selectResult = await this._pool.query("SELECT * FROM t_albums");
    return selectResult.rows;
  }

  async retrieveAlbumById(albumIdentifier) {
    const albumSelect = {
      text: `SELECT id, name, year, "coverUrl" FROM t_albums WHERE id = $1`,
      values: [albumIdentifier],
    };

    const songsSelect = {
      text: "SELECT * FROM t_songs WHERE album_id = $1",
      values: [albumIdentifier],
    };

    const albumData = await this._pool.query(albumSelect);
    const songsData = await this._pool.query(songsSelect);

    if (!albumData.rows.length) {
      throw new NotFoundError("Album not found");
    }

    return {
      ...albumData.rows[0],
      songs: songsData.rows,
    };
  }

  async modifyAlbumById(albumIdentifier, { title, releaseYear }) {
    const updateQuery = {
      text: `
        UPDATE t_albums SET name = $1, year = $2
        WHERE id = $3 RETURNING id, name, year
        `,
      values: [title, releaseYear, albumIdentifier],
    };

    const updateResult = await this._pool.query(updateQuery);

    if (!updateResult.rows.length) {
      return null;
    }

    return updateResult.rows[0];
  }

  async removeAlbumById(albumIdentifier) {
    const checkAlbumQuery = {
      text: `SELECT id FROM t_albums WHERE id = $1`,
      values: [albumIdentifier],
    };

    const albumExists = await this._pool.query(checkAlbumQuery);

    if (!albumExists.rows.length) {
      throw new NotFoundError("Album not found");
    }

    const deleteQuery = {
      text: "DELETE FROM t_albums WHERE id = $1 RETURNING id",
      values: [albumIdentifier],
    };

    const deleteResult = await this._pool.query(deleteQuery);

    if (!deleteResult.rows.length) {
      throw new InvariantError("Failed to delete album");
    }

    return deleteResult.rows[0].id;
  }

  async addLikeToAlbum(userIdentifier, albumIdentifier) {
    const checkAlbumQuery = {
      text: `
        SELECT id FROM t_albums WHERE id = $1
      `,
      values: [albumIdentifier],
    };

    const albumExists = await this._pool.query(checkAlbumQuery);

    if (!albumExists.rows.length) {
      throw new NotFoundError("Unknown album");
    }

    const checkLikeQuery = {
      text: `
        SELECT id FROM t_album_likes WHERE user_id = $1 AND album_id = $2
      `,
      values: [userIdentifier, albumIdentifier],
    };

    const likeExists = await this._pool.query(checkLikeQuery);

    if (likeExists.rows.length) {
      throw new InvariantError("Already liked previously");
    }

    const likeIdentifier = "likes-" + nanoid(16);

    const insertLikeQuery = {
      text: `
      INSERT INTO t_album_likes (id, user_id, album_id)
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      values: [likeIdentifier, userIdentifier, albumIdentifier],
    };

    const insertResult = await this._pool.query(insertLikeQuery);

    if (!insertResult.rows.length) {
      throw new InvariantError("Failed to add like");
    }

    this._caches.delete(this._likesPrefix + albumIdentifier);
    return insertResult.rows[0].id;
  }

  async getAlbumLikes(albumIdentifier) {
    let likeCount = null;

    try {
      likeCount = await this._caches.get(this._likesPrefix + albumIdentifier);
    } catch (error) {
      const selectLikesQuery = {
        text: "SELECT * FROM t_album_likes WHERE album_id = $1",
        values: [albumIdentifier],
      };

      const selectResult = await this._pool.query(selectLikesQuery);
      likeCount = selectResult.rows.length;
      await this._caches.set(this._likesPrefix + albumIdentifier, likeCount);

      return {
        likes: likeCount,
        source: "database",
      };
    }

    return {
      likes: likeCount,
      source: "cache",
    };
  }

  async removeLikeFromAlbum(userIdentifier, albumIdentifier) {
    const deleteLikeQuery = {
      text: `
      DELETE FROM t_album_likes WHERE user_id = $1 AND album_id = $2 RETURNING id
      `,
      values: [userIdentifier, albumIdentifier],
    };

    const deleteResult = await this._pool.query(deleteLikeQuery);

    if (!deleteResult.rows.length) {
      throw new InvariantError("Failed to remove like");
    }

    this._caches.delete(this._likesPrefix + albumIdentifier);
    return deleteResult.rows[0].id;
  }

  async uploadAlbumCover(albumIdentifier, coverFile, fileMetadata) {
    const checkAlbumQuery = {
      text: `SELECT "coverUrl" FROM t_albums WHERE id = $1`,
      values: [albumIdentifier],
    };

    const checkResult = await this._pool.query(checkAlbumQuery);

    if (!checkResult.rows.length) {
      throw new NotFoundError("Album not found");
    }

    await this.removeCoverFile(albumIdentifier);

    const coverFilename = await this.saveCoverFile(coverFile, fileMetadata);

    if (coverFilename) {
      const updateQuery = {
        text: `UPDATE t_albums SET filename = $1, "coverUrl" = $2 WHERE id = $3 RETURNING id`,
        values: [
          coverFilename,
          `http://${process.env.HOST}:${process.env.PORT || "5000"}/albums/covers/${coverFilename}`,
          albumIdentifier,
        ],
      };

      const updateResult = await this._pool.query(updateQuery);

      if (!updateResult.rows.length) {
        throw new InvariantError("Cover upload failed");
      }
    }
  }

  saveCoverFile(fileStream, metadata) {
    const filename = +new Date() + metadata.filename;
    const filePath = path.join(this._coverFolder, filename);

    return new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(filePath);

      writeStream.on("error", (error) => reject(error));
      fileStream.pipe(writeStream);
      fileStream.on("end", () => resolve(filename));
    });
  }

  async removeCoverFile(albumIdentifier) {
    const selectQuery = {
      text: "SELECT filename FROM t_albums WHERE id = $1",
      values: [albumIdentifier],
    };

    const selectResult = await this._pool.query(selectQuery);

    if (!selectResult.rows[0]) {
      return null;
    }

    const { filename } = selectResult.rows[0];

    if (filename) {
      const filePath = path.join(this._coverFolder, filename);
      return new Promise((resolve, reject) => {
        fs.unlink(filePath, (error) => {
          if (error) {
            return reject(error);
          }

          return resolve("Cover file deleted successfully");
        });
      });
    }
  }
}

module.exports = AlbumsService;
