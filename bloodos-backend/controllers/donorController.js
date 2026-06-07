const Donor = require("../models/Donor");

const getAllDonors = async (req,res)=>{
  try{
    const donors = await Donor.find();
    res.json(donors);
  }catch(err){
    res.status(500).json({
      message: err.message
    });
  }
};

const getTopDonors = async (req,res)=>{
  try{
    const donors = await Donor.find()
      .limit(10);

    res.json(donors);
  }catch(err){
    res.status(500).json({
      message: err.message
    });
  }
};

module.exports = {
  getAllDonors,
  getTopDonors
};