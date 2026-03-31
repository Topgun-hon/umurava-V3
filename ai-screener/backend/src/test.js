


// Your Google API Key
const API_KEY = "AIzaSyA0lqigr7qisDMkG12DawRUyS7CxjedSiI"; // replace with your key

// Base URL for the Generative AI API
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

// Function to list available models
async function listModels() {
  try {
    const response = await fetch(`${BASE_URL}/models?key=${API_KEY}`);
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    else{
      console.log(response);
    }
  } catch (error) {
    console.error("Error fetching models:", error);
  }
}
listModels();

