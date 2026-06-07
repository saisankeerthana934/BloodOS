const fs = require("fs");
const csv = require("csv-parser");

fs.createReadStream("Dataset.csv")
  .pipe(csv())
  .on("headers", (headers) => {
    console.log(headers);
  });