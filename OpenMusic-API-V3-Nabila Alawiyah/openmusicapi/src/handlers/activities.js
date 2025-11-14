const autoBind = require("auto-bind");
const Joi = require("joi");
class ActivitiessHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async getActivitiesByPlaylistIdHandler(request) {
    const { id: playlistId } = request.params;
    const { userId } = request.auth.credentials;

    const activities = await this._service.getActivitiesByPlaylistId(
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
