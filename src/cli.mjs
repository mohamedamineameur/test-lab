#!/usr/bin/env node
import { runCli } from './runner.js';

process.exitCode = await runCli(process.argv);
