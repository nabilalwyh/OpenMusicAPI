/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {

  pgm.sql(`
    ALTER TABLE t_albums
    DROP CONSTRAINT IF EXISTS t_albums_year_check;
  `);

  pgm.sql(`
    ALTER TABLE t_songs
    DROP CONSTRAINT IF EXISTS t_songs_year_check;
  `);

  pgm.dropIndex("t_songs", "title", { ifExists: true });
  pgm.dropIndex("t_songs", "performer", { ifExists: true });

  pgm.dropConstraint("t_songs", "t_songs_album_id_fkey", { ifExists: true });

  pgm.addConstraint("t_songs", "t_songs_album_id_fkey", {
    foreignKeys: {
      columns: "album_id",
      references: '"t_albums"(id)',
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  });

  pgm.alterColumn("t_songs", "duration", { notNull: false });

  pgm.createTable("t_users", {
    id: {
      type: "VARCHAR(50)",
      primaryKey: true,
    },
    username: {
      type: "TEXT",
      notNull: true,
      unique: true,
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

  pgm.addConstraint("t_playlist_songs", "unique_playlist_id_and_song_id", {
    unique: ["playlist_id", "song_id"],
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

  pgm.addConstraint(
    "t_playlist_collaborators",
    "unique_playlist_id_and_collaborator_id",
    {
      unique: ["playlist_id", "collaborator_id"],
    }
  );

  // F. t_playlist_activities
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
};


/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("t_playlist_activities");
  pgm.dropTable("t_playlist_collaborators");
  pgm.dropTable("t_playlist_songs");
  pgm.dropTable("t_playlists");
  pgm.dropTable("t_tokens");
  pgm.dropTable("t_users");

  pgm.dropConstraint("t_songs", "t_songs_album_id_fkey", { ifExists: true });

  pgm.addConstraint("t_songs", "t_songs_album_id_fkey", {
    foreignKeys: {
      columns: "album_id",
      references: "t_albums(id)",
      onDelete: "SET NULL",
      onUpdate: "CASCADE",
    },
  });

  pgm.createIndex("t_songs", "title");
  pgm.createIndex("t_songs", "performer");

  pgm.sql(`
    ALTER TABLE t_albums
    ADD CONSTRAINT t_albums_year_check CHECK (year > 0);
  `);

  pgm.sql(`
    ALTER TABLE t_songs
    ADD CONSTRAINT t_songs_year_check CHECK (year > 0);
  `);
};
