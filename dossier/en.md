Do you know what the first Tron movie, Minecraft and the cybersecurity side of Cloudflare have in common? No? Well, that means you have to stay until the end of this article!

Today, we are going to talk about infinite worlds in video games. I don't think I lose anyone if I talk about Minecraft, you know, this slightly popular game where you are dropped into infinite cubic worlds and where you can literally do anything. OK, even if when we were younger the idea maybe crossed our mind that some happy Bob built the worlds by hand, we quickly notice that every time we launch a Minecraft game, our world is different! Poor Bob... No, seriously, we are going to look at what is behind it!

*At the very bottom of this page, there is the little website I made for the video: it generates the islands directly in your browser.*

## How does a computer do random?

First, we are going to look at this first point: how can our computer generate a totally different map every time? At its core, our computer is a bunch of switches and, as far as I know, every time I turn my lamp on and off, I don't get a random result. So we are going to start with pseudo-random number generation in computer science! Like I said before, our computer can only do deterministic calculations, which means they only have one solution... cheating, hence the "pseudo" in pseudo-random, because a computer, by itself, is not able to create randomness.

In computer science, our goal is going to be to find a mathematical function that gives us a sequence of numbers that look random. To be more precise, looking random means they follow some mathematical properties. Said like that it sounds very complicated, but after a small example you will see, it's trivial. Imagine you have this "random number" function and you can ask it for a random number between 0 and 1. We are going to ask it for a lot of them. Well, if after asking for 200 numbers this function gave you almost only numbers between 0 and 0.25, basically it means it's bad. You're going to tell me "well done Sherlock, it's easy to see that your function is bad". Well, not that much actually, because who tells you that a function that worked on the first two hundred thousand numbers will work on the next ones? Do you feel it coming, the rabbit hole full of heavy mathematicians writing proofs of thousands of pages?

Anyway, today I am going to introduce you to the theory of **linear congruential generators**! Don't worry, it's only the mathematicians being overzealous, the titles and all that! It's an algorithm that gives you integers in a pseudo-random way. You see this equation:

$$
X_{n+1} = (A \cdot X_n + C) \bmod M
$$

The modulo is the remainder of the integer division. Quickly, 25 modulo 10 is 5, because 25 divided by 10 is 2 plus a remainder of 5. So roughly, if your A, C and M are well chosen, you multiply your previous number by A, add C and then you divide it by M, and the remainder of the division is your next random number. OK, I made you believe that these A, C and M were the right ones, but the ones people use to get a perfect sequence of random numbers are more complicated, typically $A = 16807$, $C = 0$ and $M = 2^{31}-1$.

## The seed

Now you're going to tell me: "but which X do I start with?". And this is the most interesting point. When you have a function as beautiful as this one and you take two different starting points, you will get two completely different sequences of numbers. This is what we call the generation key, or **seed**. Your key is the first value and then all the others are generated from there. Actually that's it, when you launch the generation of two Minecraft worlds, you use two different seeds.

This is the moment we come back to Cloudflare. We understood that doing random in computer science is complicated, especially since (I didn't tell you) with most algorithms, if someone has access to several of the randomly generated numbers, they can go back to the key and so predict all the past and future numbers, which means someone could decode all your past messages, and that's pretty bad. So how do massive companies like Cloudflare provide thousands of truly random encryption keys to their clients? There is only one way: they use the randomness of our world, because in our world we have either truly random events like nuclear decay, or things that are extremely hard to predict like fluid physics. Cloudflare has in its offices a **wall of lava lamps** that they take pictures of at regular intervals and, with the pixel values of the lava lamp picture, they make a generation key, a seed. So like that, every 30 min, they take a new picture and they have a completely random key that generates pseudo-random numbers. With two or three other precautions, you can make a system that nobody can hack as long as they don't see the lava lamps. Clever, right!

## Noises, soft randomness

Now we have the base, a seed gives us random numbers! But when we open Minecraft, we have mountains, lakes, etc. Here, if I use my random number generator to create my map, I will literally get horrible stuff everywhere. If for example I want to create a map in two dimensions and I say that the height of a pixel is given by my random number function... Well, my map looks like absolutely nothing... This is the moment we would need randomness that is continuous, that is soft!

And here, a solution comes directly to mind! What if I used my random generator to set the height of some points at regular intervals and then I connected these points together? I get well defined, sharp valleys and peaks. With this little exercise, we just defined together **value noise**! This noise is good for very marked edges and rocky, sharp patterns.

Now, a small variation: if I use my random generator to set the position of points in intervals of size 1, and then I connect my different points by setting the values in between as the distance to the nearest reference point. You just defined **Voronoi noise**! It's a very cheap noise that we can use to simulate textures with cells, like tree bark or plants!

OK... We would like to find one last way to simulate clouds, fire, things like that. This is the moment we are going to talk about Tron! What if I took my intervals again but instead of setting a point randomly, I randomly set the slope at each of the ends? And then I connect each of these ends in a continuous way. That gives us this noise which is very soft and which, this time, can be used for more organic things like fire, clouds, etc. And it's this noise that Mister Perlin created for the graphics engine that made it possible to generate the first Tron movie. He wanted to generate organic shapes and special effects on the computer, so he found a very optimized algorithm to help make this movie: **Perlin noise**.

## From noises to an island

OK, you're going to tell me I'm boring you with my noises, we are still very far from beautiful snowy mountains... How do we go from these basic building blocks to a finished product that looks like a beautiful map you can explore? This is the moment you need to talk to your artistic side! Basically we can do whatever we want with noises: add them, subtract them, change their frequency, their amplitude... I won't spend too long on it, but one of the main techniques is to combine them into **fractals**. The goal is to stack them, doubling the frequency and dividing the amplitude by two each time. It's thanks to this technique that we get well detailed mountains.

Today, we are going to build a map in the shape of an island! To do that, we are going to mix a stack of Perlin noise with another one of value noise. On top of that we add a special term that makes sure there will be no land on the edges of our map, so we get an island shape for sure. After this first step we get a pretty basic height map of our island.

This is the moment we can do one more calculation pass to give a much more natural feeling. To do that, we are going to arbitrarily define height sections and give them names. In our case we will have: deep water, shallow water, beach, grass and dirt, rock and finally snow. These categories are going to be useful for two things mainly. The first one is to define the color of our terrain. It will be much easier to recognize an island when the sand is yellow, the water blue and so on! On top of that we can apply a trick, which is that we modulate the height of our terrain depending on the type! As you can imagine, beaches always have a gentle slope while the snowy peaks, we want them really sharp, we are Kaizen. We also take this chance to flatten the water because, except for waterfalls, the sea is basically flat! Before showing you the result, I added a fake lighting function so we can see the relief.

![A generated island: gentle beaches, really sharp snowy peaks](cover.webp)

As you can see, by applying this transformation function, we get a terrain that is pretty harmonious, with always gentle beaches and really twisted mountains. This kind of trick is the main method to make sure a procedural generation always has the same characteristics. If our worlds are too different, our player could simply find it too hard to start a new game. You have to guarantee a gameplay that doesn't change completely!

## What's next?

OK, today we barely scratched the surface of procedural generation, because with this concept you can literally create everything: vegetation, villages and even animals. When you take a game like No Man's Sky, absolutely everything is procedural. The hardest part then becomes creating the set of rules that lets the player have fun while making sure they are not totally lost on each new exploration, because a lost player is often a player who doesn't play anymore.

I made a little website that recreates the islands you saw here, it's just below: change the seed and watch a new island appear! The code is open source, there is also the base in Python (`main.py`). I commented everything so it's easy to understand, and for those who are curious about more aggressive and much more serious code, you will have to wait for the next videos on this topic, I have plenty of things in my bag!

In the end, procedural is a parallel way of creating our games and our environments. We go from directly defining the environments our player will interact with, to creating a set of rules that will give our player personalized worlds and maximum replayability! There will be more on the same topic, because procedural generation is something very important in the next game I am going to release. We will be able to talk more deeply about how to generate optimized worlds, because we often forget it, but generating millions of triangles on screen is very expensive.
