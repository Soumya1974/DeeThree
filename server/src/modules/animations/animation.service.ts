import { randomUUID } from "node:crypto";
import { UploadAnimationInput } from "./animation.types";
import { generateUploadUrl } from "../../utils/s3/s3.utils";
import { insertAnimationDetails } from "./animation.repository";

export const handleUploadAnimationUrl = async (
    userId: string,
    input: UploadAnimationInput
): Promise<{ uploadUrl: string, animationId: string }> => {

    // const extension = {
    //     "application/octet-stream": "blend"
    // }[input.contentType];

    const animationId = randomUUID();
    const key = `users/${userId}/animations/${animationId}/source.blend`;

    await insertAnimationDetails(animationId, userId, key, input.size);

    const uploadUrl = await generateUploadUrl(
        key,
        input.contentType,
        input.size
    )

    return {
        uploadUrl,
        animationId,
    };
}