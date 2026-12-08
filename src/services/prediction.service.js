const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");
const Prediction = require("../models/prediction.model");

const MODEL_VERSION = process.env.MODEL_VERSION || "v1.0";

const modelPath = process.env.MODEL_PATH
    ? path.resolve(process.env.MODEL_PATH)
    : path.join(__dirname, "../../modelo/modelo.onnx");

const normPath = process.env.NORM_PATH
    ? path.resolve(process.env.NORM_PATH)
    : path.join(__dirname, "../../modelo/normalizacion.json");

const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;

async function initModel() {
    session = await ort.InferenceSession.create(modelPath);
    console.log("Modelo ONNX cargado correctamente");
}

function isReady() {
    return Boolean(session);
}

function getModelVersion() {
    return MODEL_VERSION;
}

function getFeatures() {
    return norm.features;
}

async function predict(features, meta = {}) {
    if (!session) {
        const error = new Error("Model is not ready");
        error.status = 503;
        throw error;
    }

    if (
        !Array.isArray(features) ||
        features.length !== norm.mean.length ||
        !features.every(v => typeof v === "number" && Number.isFinite(v))
    ) {
        const error = new Error(
            `Se esperan ${norm.mean.length} valores numéricos`
        );
        error.status = 400;
        throw error;
    }

    const start = Date.now();

    const datos = features.map((valor, i) =>
        (valor - norm.mean[i]) / norm.scale[i]
    );

    const tensor = new ort.Tensor(
        "float32",
        Float32Array.from(datos),
        [1, datos.length]
    );

    const resultado = await session.run({
        [session.inputNames[0]]: tensor
    });

    const prediccion = resultado[session.outputNames[0]].data[0];
    const latencyMs = Date.now() - start;

    // Guardar predicción y metadatos en MongoDB
    const registro = new Prediction({
        dataId: meta.dataId || null,
        features,
        featureCount: features.length,
        prediction: prediccion,
        source: meta.source || "unknown",
        correlationId: meta.correlationId || null,
        latencyMs,
        modelVersion: MODEL_VERSION
    });

    const saved = await registro.save();
    return saved;
}

module.exports = {
    initModel,
    isReady,
    getModelVersion,
    getFeatures,
    predict
};