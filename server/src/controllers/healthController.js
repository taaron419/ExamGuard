const getHealth = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "examguard-api",
  });
};

module.exports = { getHealth };
