import { randomUUID } from "node:crypto";
import { UploadAnimationInput } from "./animation.types";
import { generateUploadUrl } from "../../utils/s3/s3.utils";

export const handleUploadAnimationUrl = async (
    userId: String,
    input: UploadAnimationInput
): Promise<{ uploadUrl: string, key: string }> => {

    // const extension = {
    //     "application/octet-stream": "blend"
    // }[input.contentType];

    const animationId = randomUUID();
    const key = `users/${userId}/animations/${animationId}/source.blend`;

    const uploadUrl = await generateUploadUrl(
        key,
        input.contentType,
        input.size
    )

    return {
        uploadUrl,
        key,
    };
}