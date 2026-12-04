
export const createComment = async(req, res) => {
    res.json({
        message: "Comment created",
    });
};

export const getComments = async(req, res) => {
    res.json({
        message: "Comments retrieved",
    });
};

export const getComment = async(req, res) => {
    res.json({
        message: `Retrieved comment id - ${req.params.id}`,
    });
};

export const deleteComment = async(req, res) => {
    res.json({
        message: `Deleted comment id - ${req.params.id}`,
    });
};