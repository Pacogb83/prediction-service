const predictionService = require("../services/prediction.service");

function health(req, res) {
    res.status(200).json({
        status: "ok",
        service: "prediction-service"
    });
}

function ready(req, res) {
    const modelVersion = predictionService.getModelVersion();

    if (!predictionService.isReady()) {
        return res.status(503).json({
            ready: false,
            modelVersion,
            message: "Model is not ready"
        });
    }

    res.status(200).json({
        ready: true,
        modelVersion
    });
}

function getFeatures(req, res) {
    res.status(200).json({
        features: predictionService.getFeatures()
    });
}

async function predict(req, res) {
    try {
        const { features, meta } = req.body || {};

        const saved = await predictionService.predict(features, meta);

        res.status(201).json({
            predictionId: saved._id,
            prediction: saved.prediction,
            timestamp: saved.timestamp.toISOString(),
            latencyMs: saved.latencyMs
        });
    } catch (error) {
        console.error(error);
        const status = error.status || 500;
        res.status(status).json({
            error: status === 400 || status === 503
                ? error.message
                : "Error al ejecutar o guardar la predicción"
        });
    }
}

module.exports = {
    health,
    ready,
    getFeatures,
    predict
};