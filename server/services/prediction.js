const branchCodes = require("../data/branchCodes.json");
const axios = require("axios");

exports.predict = async payload => {
  const { data } = await axios.post(process.env.ML_API_URL, {
    ...payload, branch: Object.hasOwn(branchCodes, payload.branch) ? branchCodes[payload.branch] : payload.branch,
  }, {
    headers: { "X-ML-Secret": process.env.ML_API_SECRET },
    timeout: 120000,
    maxRedirects: 0,
  });
  if (!Number.isFinite(data.probability) || data.probability < 0 || data.probability > 1) throw new Error("Missing prediction");
  return {
    ...payload,
    placed: data.placed,
    placement_probability: data.probability,
    company: data.company,
    company_probabilities: Object.entries(data.company_probabilities || {}).map(
      ([company, probability]) => ({ company, probability })
    ),
    salary: data.salary ?? null,
  };
};
