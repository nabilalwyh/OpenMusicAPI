const { Pool } = require("pg");

class PlaylistsService {
  constructor() {
    this._pool = new Pool();
  }

  async getPlaylistService(playlistId) {
    const queryPlaylist = {
      text: `
          SELECT id, name FROM t_playlists WHERE id = $1
        `,
      values: [playlistId],
    };
    const resultPlaylist = await this._pool.query(queryPlaylist);

    if (!resultPlaylist.rows.length) {
      throw new NotFoundError("Playlist tidak ditemukan");
    }

    const querySongs = {
      text: `
        SELECT 
          s.id AS id,
          s.title AS title,
          s.performer AS performer
        FROM t_playlist_songs ps
        INNER JOIN t_songs s ON s.id = ps.song_id
        WHERE ps.playlist_id = $1`,
      values: [playlistId],
    };

    const resultSongs = await this._pool.query(querySongs);
    const playlist = { ...resultPlaylist.rows[0], songs: resultSongs.rows };

    return playlist;
  }
}

module.exports = PlaylistsService;
