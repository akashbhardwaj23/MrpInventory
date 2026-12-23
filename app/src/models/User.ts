import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  businessName: {
    type: String,
    required: true,
    trim: true
  }
}, {
  methods: {
    async comparePassword(password: string) {
      return bcrypt.compare(password, this.password)
    }
  }, timestamps: true
}
)

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  try {
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt);
  } catch (error) {
    console.log("Error in password hashing", error);
    throw error;
  }
});

const User = mongoose.model('User', userSchema);

export default User;