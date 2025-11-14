const routes = (handler) => [
  {
    method: "POST",
    path: "/songs",
    handler: handler.addSongHandler,
  },
  {
    method: "GET",
    path: "/songs",
    handler: handler.getAllSongsHandler,
  },
  {
    method: "GET",
    path: "/songs/{song_id}",
    handler: handler.getSongByIdHandler,
  },
  {
    method: "PUT",
    path: "/songs/{song_id}",
    handler: handler.updateSongByIdHandler,
  },
  {
    method: "DELETE",
    path: "/songs/{song_id}",
    handler: handler.deleteSongByIdHandler,
  },
];

module.exports = routes;
