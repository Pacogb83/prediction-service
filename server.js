require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./src/app");
const predictionService = require("./src/services/prediction.service");

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/predictions";

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log("Conexión a MongoDB establecida");
    })
    .catch(err => {
        console.error("Error de conexión a MongoDB:", err);
    });

app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
});

predictionService.initModel().catch(error => {
    console.error("Error al cargar el modelo ONNX:", error);
});