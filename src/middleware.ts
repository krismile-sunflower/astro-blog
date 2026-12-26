import { defineMiddleware } from "astro:middleware";

const getPathName = defineMiddleware(async (context, next) => {
  context.locals.pathname = context.url.pathname;
  return next();
});

export const onRequest = getPathName;