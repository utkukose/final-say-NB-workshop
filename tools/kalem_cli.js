/* Prints Kalem's answer key (error type per sentence) for the parameters given as JSON. */
const path = require('path');
const K = require(path.join(__dirname, '..', 'docs', 'assets', 'js', 'kalem.js'));
globalThis.Kalem = K;
require(path.join(__dirname, '..', 'docs', 'assets', 'js', 'scenarios.js'));
const params = JSON.parse(process.argv[2]);
process.stdout.write(JSON.stringify(K.answerKey(K.plan(params))));
