#!/usr/bin/env bun
import { runImageCli } from "../lib/image-cli";

const exitCode = await runImageCli({
  argv: process.argv.slice(2),
  env: process.env,
  cwd: process.cwd(),
});

process.exit(exitCode);
