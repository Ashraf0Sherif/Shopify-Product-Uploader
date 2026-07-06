const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");

async function uploadImage(stagedTarget, imagePath) {

    console.log("Uploading image...");

    const form = new FormData();

    // Add all Shopify parameters
    stagedTarget.parameters.forEach(param => {
        form.append(param.name, param.value);
    });

    // Add image file
    form.append(
        "file",
        fs.createReadStream(imagePath)
    );

    const response = await axios.post(
        stagedTarget.url,
        form,
        {
            headers: form.getHeaders(),
            maxBodyLength: Infinity
        }
    );

    if (response.status !== 201) {
        throw new Error("Image upload failed.");
    }

    console.log("Image uploaded successfully ✅");

    return stagedTarget.resourceUrl;

}

module.exports = {
    uploadImage
};