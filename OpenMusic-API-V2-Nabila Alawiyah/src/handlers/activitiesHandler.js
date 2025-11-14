const autoBind = require("auto-bind");

class ActivitiessHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async getActivitiesByPlaylistIdHandler(request) {
    const { id: playlistId } = request.params;
    const { userId } = request.auth.credentials;

    const activities = await this._service.getActivitiesByPlaylistIdService(
      userId,
      playlistId
    );

    return {
      status: "success",
      data: {
        playlistId,
        activities,
      },
    };
  }
}

module.exports = ActivitiessHandler;
