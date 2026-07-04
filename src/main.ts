"use strict";
import logger from "morgan";
import session from "express-session";
import express from "express";
import type { Request, Response } from "express";
import redis from "redis";
import { RedisStore } from "connect-redis";

const app = express();

const setCounter = (req: Request) => {
  if (req.session.views) {
    req.session.views++;

    return;
  }

  req.session.views = 1;
};

async function start() {
  const redisClient = redis.createClient({
    socket: {
      host: "localhost",
      port: 6379,
    },
  });

  await redisClient.connect();

  redisClient.on("error", (err) => {
    console.error("Redis error:", err);
  });

  redisClient.on("connect", () => {
    console.log("Connected to Redis");
  });

  const store = new RedisStore({
    client: redisClient,
    prefix: "session:",
  });

  app.use(logger("dev"));

  app.use(
    session({
      resave: false,
      saveUninitialized: false,
      secret: "super-secret-word",
      store: store,
      cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        secure: false,
        httpOnly: true,
      },
    }),
  );

  app.get("/", (req: Request, res: Response) => {
    setCounter(req);
    res.send("<p>viewed <strong>" + req.session.views + "</strong> times.</p>");
  });

  app.listen(3000, () => {
    console.log("Server running on port 3000");
  });
}

start().catch(console.error);
