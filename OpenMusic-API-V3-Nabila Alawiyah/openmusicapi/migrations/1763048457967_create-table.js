/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.createTable("t_users", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    username: {
      type: "TEXT",
      notNull: true,
    },
    fullname: {
      type: "TEXT",
      notNull: true,
    },
    password: {
      type: "TEXT",
      notNull: true,
    },
  });

  pgm.createTable("t_tokens", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    user_id: {
      type: "VARCHAR(50)",
      references: '"t_users"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    token: {
      type: "TEXT",
      notNull: true,
    },
  });

  pgm.createTable("t_albums", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    name: {
      type: "TEXT",
      notNull: true,
    },
    year: {
      type: "INTEGER",
      notNull: true,
    },
    filename: {
      type: "TEXT",
      notNull: false,
    },
    coverUrl: {
      type: "TEXT",
      notNull: false,
    },
  });

  pgm.createTable("t_songs", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    title: {
      type: "TEXT",
      notNull: true,
    },
    year: {
      type: "INTEGER",
      notNull: true,
    },
    genre: {
      type: "TEXT",
      notNull: true,
    },
    performer: {
      type: "TEXT",
      notNull: true,
    },
    duration: {
      type: "INTEGER",
      notNull: false,
    },
    album_id: {
      type: "VARCHAR(50)",
      references: '"t_albums"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  });

  pgm.createTable("t_playlists", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    name: {
      type: "TEXT",
      notNull: true,
    },
    owner_id: {
      type: "VARCHAR(50)",
      references: '"t_users"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    username: {
      type: "TEXT",
      notNull: true,
    },
  });

  pgm.createTable("t_playlist_songs", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    playlist_id: {
      type: "VARCHAR(50)",
      references: '"t_playlists"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    song_id: {
      type: "VARCHAR(50)",
      references: '"t_songs"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  });

  pgm.createTable("t_playlist_collaborators", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    playlist_id: {
      type: "VARCHAR(50)",
      references: '"t_playlists"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    collaborator_id: {
      type: "VARCHAR(50)",
      references: '"t_users"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  });

  pgm.createTable("t_playlist_activities", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    playlist_id: {
      type: "VARCHAR(50)",
      references: '"t_playlists"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    song_id: {
      type: "VARCHAR(50)",
      references: '"t_songs"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    title: {
      type: "TEXT",
      notNull: true,
    },
    action: {
      type: "TEXT",
      notNull: true,
    },
    user_id: {
      type: "VARCHAR(50)",
      references: '"t_users"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    username: {
      type: "TEXT",
      notNull: true,
    },
    time: {
      type: "TIMESTAMP",
      notNull: true,
    },
  });

  pgm.createTable("t_album_likes", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    user_id: {
      type: "VARCHAR(50)",
      references: '"t_users"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    album_id: {
      type: "VARCHAR(50)",
      references: '"t_albums"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */

exports.down = (pgm) => {
  pgm.dropTable("t_playlist_collaborators");
  pgm.dropTable("t_playlist_activities");
  pgm.dropTable("t_playlist_songs");
  pgm.dropTable("t_album_likes");
  pgm.dropTable("t_playlists");
  pgm.dropTable("t_songs");
  pgm.dropTable("t_albums");
  pgm.dropTable("t_tokens");
  pgm.dropTable("t_users");
};
